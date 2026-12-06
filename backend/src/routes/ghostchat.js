import express from 'express';
import crypto from 'crypto';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Ephemeral in-memory rolling buffer (max 50 public messages, 1-hour TTL for private DMs, NEVER persisted to DB/disk)
const MAX_MESSAGES = 50;
const DM_TTL_MS = 3600 * 1000; // 1 hour
const liveMessages = [];
const privateMessages = [];
const activeUsers = new Map(); // lowerGuestId -> { guestId, sessionToken, lastSeen }

function toPublicMessage(m) {
  if (!m) return m;
  const { senderSessionToken, ...pub } = m;
  return pub;
}

function pruneExpiredDms() {
  const now = Date.now();
  for (let i = privateMessages.length - 1; i >= 0; i -= 1) {
    if (now >= privateMessages[i].expiresAt) {
      privateMessages.splice(i, 1);
    }
  }
}

setInterval(pruneExpiredDms, 30 * 1000).unref?.();

// Strict sexual/NSFW & spam moderation patterns
const NSFW_PATTERNS = [
  /\b(porn|xxx|nsfw|nude|nudes|naked|sex|sexual|hentai|erotic|blowjob|handjob|dick|cock|pussy|boobs|tits|vagina|penis|cum|orgasm|masturbate|horny|slut|whore|bitch|escort|onlyfans|camgirl|fuck|fucking)\b/i
];

const SPAM_PATTERNS = [
  /(https?:\/\/\S+){3,}/i,
  /(.)\1{9,}/i,
  /\b(free\s*crypto|earn\s*\$\d+|click\s*here\s*to\s*win|whatsapp\s*me\s*for\s*loan|telegram\s*signal|casino|betting\s*tips)\b/i
];

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd && typeof fwd === 'string') {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}

async function getActiveIpBan(ip) {
  await runSql('DELETE FROM ghostchat_bans WHERE expires_at <= NOW()');
  return queryOne('SELECT * FROM ghostchat_bans WHERE ip = ? AND expires_at > NOW()', [ip]);
}

async function banIpFor24Hours(ip, reason) {
  await runSql(
    `INSERT INTO ghostchat_bans (ip, reason, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))
     ON DUPLICATE KEY UPDATE
       reason = VALUES(reason),
       expires_at = DATE_ADD(NOW(), INTERVAL 24 HOUR)`,
    [ip, reason]
  );
  return getActiveIpBan(ip);
}

function checkModeration(text) {
  const str = String(text || '');
  for (const re of NSFW_PATTERNS) {
    if (re.test(str)) {
      return { blocked: true, reason: 'Sexual / NSFW content is strictly prohibited in English Room.' };
    }
  }
  for (const re of SPAM_PATTERNS) {
    if (re.test(str)) {
      return { blocked: true, reason: 'Spam or promotional flooding is strictly prohibited in English Room.' };
    }
  }
  return { blocked: false };
}

// Fast rule-based English correction for instant subtle chat suggestions
function quickGrammarFix(rawText) {
  const original = String(rawText || '').trim();
  if (!original || original.length < 4 || !/[a-zA-Z]{2,}/.test(original)) return '';
  // Skip pure @mentions or very short single-word greetings
  const words = original.split(/\s+/).filter((w) => !w.startsWith('@'));
  if (words.length < 2) return '';

  let fixed = original;
  const rules = [
    [/\b(i)\s+(going|coming|doing|working|eating|sleeping|studying|playing|learning|watching|waiting|trying|living|staying|talking|reading|writing|thinking)\b/gi, 'I am $2'],
    [/\b(he|she|it)\s+(going|coming|doing|working|eating|sleeping|studying|playing|learning|watching|waiting|trying|living|staying|talking|reading|writing)\b/gi, '$1 is $2'],
    [/\b(you|we|they)\s+(going|coming|doing|working|eating|sleeping|studying|playing|learning|watching|waiting|trying|living|staying|talking|reading|writing)\b/gi, '$1 are $2'],
    [/\bwhere\s+(you|we|they)\s+going\b/gi, 'where are $1 going'],
    [/\bwhat\s+(you|we|they)\s+doing\b/gi, 'what are $1 doing'],
    [/\bi\s+want\s+go\b/gi, 'I want to go'],
    [/\bi\s+want\s+learn\b/gi, 'I want to learn'],
    [/\bi\s+am\s+agree\b/gi, 'I agree'],
    [/\bi\s+am\s+having\s+(a|an|two|three|some|many)\b/gi, 'I have $1'],
    [/\bdidn['’]?t\s+went\b/gi, "didn't go"],
    [/\bdidn['’]?t\s+knew\b/gi, "didn't know"],
    [/\bdidn['’]?t\s+ate\b/gi, "didn't eat"],
    [/\byesterday\s+i\s+go\b/gi, 'Yesterday I went'],
    [/\b(he|she)\s+don['’]?t\b/gi, "$1 doesn't"],
    [/\bmore\s+better\b/gi, 'much better'],
    [/\bcan\s+able\s+to\b/gi, 'can'],
    [/\bgoing\s+to\s+market\b/gi, 'going to the market'],
    [/\bgoing\s+to\s+office\b/gi, 'going to the office'],
    [/\bmyself\s+([A-Z][a-z]+)\b/g, "I'm $1"],
    [/\brevert\s+back\b/gi, 'get back to you'],
    [/\brepeat\s+again\b/gi, 'repeat']
  ];

  let changed = false;
  for (const [rx, rep] of rules) {
    if (rx.test(fixed)) {
      fixed = fixed.replace(rx, rep);
      changed = true;
    }
  }
  if (!changed) return '';
  fixed = fixed.replace(/\bi\b/g, 'I');
  if (/^[a-z]/.test(fixed)) fixed = fixed[0].toUpperCase() + fixed.slice(1);
  return fixed.trim();
}

// Background lightweight Groq grammar polish for Live Chat messages (never blocks message send)
let cachedGroqKey = '';
let cachedGroqKeyAt = 0;

async function getGroqApiKeyCached() {
  if (Date.now() - cachedGroqKeyAt < 60_000) return cachedGroqKey;
  try {
    const row = await queryOne('SELECT ai_api_key FROM speaking_partner_settings WHERE id = 1');
    const k = String(row?.ai_api_key || '').trim();
    cachedGroqKey = /^gsk_/i.test(k) ? k : '';
    cachedGroqKeyAt = Date.now();
  } catch {
    cachedGroqKeyAt = Date.now();
  }
  return cachedGroqKey;
}

function enrichMessageCorrectionAsync(msg) {
  const clean = String(msg?.text || '').trim();
  if (!clean || clean.length < 5 || clean.length > 300) return;
  const words = clean.split(/\s+/).filter((w) => !w.startsWith('@'));
  if (words.length < 2) return;

  (async () => {
    try {
      const groqKey = await getGroqApiKeyCached();
      if (!groqKey) return;

      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b',
          temperature: 0.2,
          reasoning_effort: 'low',
          max_completion_tokens: 220,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'Check if the chat message has an English grammar mistake or Hinglish. Return ONLY JSON: {"needs_fix": boolean, "corrected": string}. If the sentence is already natural/correct English, set needs_fix=false and corrected="". Keep @mentions unchanged. Make only minimal natural English correction.'
            },
            { role: 'user', content: clean }
          ]
        }),
        signal: AbortSignal.timeout(4500)
      });
      if (!resp.ok) return;
      const data = await resp.json();
      const raw = data?.choices?.[0]?.message?.content || '';
      const parsed = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim());
      const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (parsed?.needs_fix && typeof parsed.corrected === 'string' && parsed.corrected.trim()) {
        const candidate = parsed.corrected.trim().slice(0, 320);
        if (norm(candidate) !== norm(clean)) {
          msg.correctedText = candidate;
        }
      }
    } catch {
      // Silent ignore — never disturb live chat
    }
  })();
}

function pruneActiveUsers() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [k, v] of activeUsers.entries()) {
    if (v.lastSeen < cutoff) activeUsers.delete(k);
  }
}

router.get('/status', async (req, res) => {
  try {
    const ip = getClientIp(req);
    const ban = await getActiveIpBan(ip);
    pruneActiveUsers();
    res.json({
      banned: Boolean(ban),
      expiresAt: ban?.expires_at || null,
      reason: ban?.reason || '',
      onlineCount: Math.max(1, activeUsers.size)
    });
  } catch (err) {
    console.error('GhostChat status error:', err);
    res.status(500).json({ error: 'Failed to check chat status.' });
  }
});

router.post('/join', async (req, res) => {
  try {
    const ip = getClientIp(req);
    const ban = await getActiveIpBan(ip);
    if (ban) {
      return res.status(403).json({
        banned: true,
        expiresAt: ban.expires_at,
        error: `You are blocked from English Room for 24 hours (${ban.reason || 'policy violation'}).`
      });
    }

    const { guestId, humanVerified, sessionToken: incomingToken = '' } = req.body || {};
    const cleanGuest = String(guestId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_.-]/g, '')
      .slice(0, 24);

    if (!cleanGuest || cleanGuest.length < 2) {
      return res.status(400).json({ error: 'Please enter a username (at least 2 characters).' });
    }
    if (!humanVerified) {
      return res.status(400).json({ error: 'Please complete the "You are not a robot" verification first.' });
    }

    const mod = checkModeration(cleanGuest);
    if (mod.blocked) {
      const banRec = await banIpFor24Hours(ip, mod.reason);
      return res.status(403).json({
        kicked: true,
        banned: true,
        expiresAt: banRec?.expires_at || null,
        error: `${mod.reason} Your IP has been blocked for 24 hours.`
      });
    }

    pruneActiveUsers();
    const key = cleanGuest.toLowerCase();
    const existing = activeUsers.get(key);
    if (existing && (!incomingToken || existing.sessionToken !== incomingToken)) {
      return res.status(409).json({
        code: 'DUPLICATE_USERNAME',
        error: `Username "${existing.guestId}" is already in the room. Please choose a different name.`
      });
    }

    const sessionToken = existing?.sessionToken || crypto.randomBytes(16).toString('hex');
    activeUsers.set(key, { guestId: cleanGuest, sessionToken, lastSeen: Date.now() });
    res.json({ ok: true, guestId: cleanGuest, sessionToken });
  } catch (err) {
    console.error('GhostChat join error:', err);
    res.status(500).json({ error: 'Failed to join chat room.' });
  }
});

router.post('/leave', (req, res) => {
  const { guestId = '', sessionToken = '' } = req.body || {};
  const key = String(guestId || '').trim().toLowerCase();
  const existing = activeUsers.get(key);
  if (existing && (!sessionToken || existing.sessionToken === sessionToken)) {
    activeUsers.delete(key);
  }
  res.json({ ok: true });
});

router.get('/messages', async (req, res) => {
  try {
    const ip = getClientIp(req);
    const ban = await getActiveIpBan(ip);
    if (ban) {
      return res.status(403).json({
        banned: true,
        expiresAt: ban.expires_at,
        error: `You are blocked from English Room for 24 hours (${ban.reason || 'policy violation'}).`
      });
    }

    pruneActiveUsers();
    pruneExpiredDms();

    const guestId = String(req.query.guestId || '').trim();
    const sessionToken = String(req.query.sessionToken || '').trim();
    if (guestId) {
      const key = guestId.toLowerCase();
      const existing = activeUsers.get(key);
      if (existing) {
        if (!sessionToken || existing.sessionToken === sessionToken) {
          existing.lastSeen = Date.now();
        }
      } else if (sessionToken) {
        activeUsers.set(key, { guestId, sessionToken, lastSeen: Date.now() });
      }
    }

    // Public room messages + non-expired private 1-on-1 DMs involving this guestId
    const userDms = guestId
      ? privateMessages.filter((m) => m.senderId === guestId || m.recipientId === guestId)
      : [];
    const visible = [...liveMessages, ...userDms]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map(toPublicMessage);

    res.json({
      messages: visible,
      activeUsers: Array.from(activeUsers.values()).map((u) => u.guestId)
    });
  } catch (err) {
    console.error('GhostChat get messages error:', err);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

router.post('/messages', async (req, res) => {
  try {
    const ip = getClientIp(req);
    const ban = await getActiveIpBan(ip);
    if (ban) {
      return res.status(403).json({
        kicked: true,
        banned: true,
        expiresAt: ban.expires_at,
        error: `You are blocked from English Room for 24 hours (${ban.reason || 'policy violation'}).`
      });
    }

    const { senderId, sessionToken = '', text = '', imageData = '', audioData = '', recipientId = null } = req.body || {};
    const cleanSender = String(senderId || '').trim();
    if (!cleanSender) {
      return res.status(400).json({ error: 'Username is required.' });
    }
    if (!String(text).trim() && !imageData && !audioData) {
      return res.status(400).json({ error: 'Please enter a message, photo, or voice note.' });
    }

    const mod = checkModeration(text);
    if (mod.blocked) {
      const banRec = await banIpFor24Hours(ip, mod.reason);
      return res.status(403).json({
        kicked: true,
        banned: true,
        expiresAt: banRec?.expires_at || null,
        error: `${mod.reason} You have been kicked and your IP is blocked for 24 hours.`
      });
    }

    pruneActiveUsers();
    pruneExpiredDms();

    const senderKey = cleanSender.toLowerCase();
    const activeSender = activeUsers.get(senderKey);
    if (activeSender && sessionToken && activeSender.sessionToken !== sessionToken) {
      return res.status(409).json({
        code: 'DUPLICATE_USERNAME',
        error: 'This username belongs to another active session. Please rejoin with a different name.'
      });
    }
    const effectiveToken = activeSender?.sessionToken || sessionToken || crypto.randomBytes(16).toString('hex');
    activeUsers.set(senderKey, { guestId: cleanSender, sessionToken: effectiveToken, lastSeen: Date.now() });

    const cleanRecipient = recipientId ? String(recipientId).trim() : null;
    const cleanText = String(text || '').trim().slice(0, 1000);
    const nowMs = Date.now();
    const msg = {
      id: `${nowMs}-${Math.random().toString(36).slice(2, 8)}`,
      senderId: cleanSender,
      senderSessionToken: effectiveToken,
      recipientId: cleanRecipient,
      text: cleanText,
      correctedText: quickGrammarFix(cleanText),
      imageData: String(imageData || ''),
      audioData: String(audioData || ''),
      createdAt: new Date(nowMs).toISOString(),
      ...(cleanRecipient ? { expiresAt: nowMs + DM_TTL_MS } : {})
    };

    if (cleanRecipient) {
      privateMessages.push(msg);
    } else {
      liveMessages.push(msg);
      // Rolling 50-message limit: older messages scroll out and are permanently deleted from memory
      if (liveMessages.length > MAX_MESSAGES) {
        liveMessages.splice(0, liveMessages.length - MAX_MESSAGES);
      }
    }

    // Fire-and-forget AI grammar polish so subtle correction appears for everyone within ~0.5s
    if (cleanText && !msg.correctedText) {
      enrichMessageCorrectionAsync(msg);
    }

    res.status(201).json({ message: toPublicMessage(msg) });
  } catch (err) {
    console.error('GhostChat post message error:', err);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// Delete a message (photo / voice / text) for EVERYONE in the room — strictly verified by sender + sessionToken
router.delete('/messages/:id', (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const senderId = String(req.body?.senderId || req.query?.senderId || '').trim();
    const sessionToken = String(req.body?.sessionToken || req.query?.sessionToken || '').trim();
    if (!id || !senderId) {
      return res.status(400).json({ error: 'Message ID and username are required.' });
    }

    const tryRemove = (arr) => {
      const idx = arr.findIndex((m) => m.id === id);
      if (idx === -1) return { found: false };
      const target = arr[idx];
      if (target.senderId.toLowerCase() !== senderId.toLowerCase()) {
        return { found: true, forbidden: true };
      }
      if (target.senderSessionToken && sessionToken && target.senderSessionToken !== sessionToken) {
        return { found: true, forbidden: true };
      }
      arr.splice(idx, 1);
      return { found: true, deleted: true };
    };

    let resCheck = tryRemove(liveMessages);
    if (!resCheck.found) resCheck = tryRemove(privateMessages);

    if (!resCheck.found) {
      return res.status(404).json({ error: 'Message not found or already deleted.' });
    }
    if (resCheck.forbidden) {
      return res.status(403).json({ error: 'You can only delete your own messages.' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('GhostChat delete message error:', err);
    res.status(500).json({ error: 'Failed to delete message.' });
  }
});

router.get('/bans', requireAuth, requireAdmin, async (req, res) => {
  try {
    const bans = await queryAll('SELECT * FROM ghostchat_bans WHERE expires_at > NOW() ORDER BY id DESC');
    res.json({ bans });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load chat bans.' });
  }
});

router.delete('/bans/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await runSql('DELETE FROM ghostchat_bans WHERE id = ?', [Number(req.params.id)]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove ban.' });
  }
});

export default router;
