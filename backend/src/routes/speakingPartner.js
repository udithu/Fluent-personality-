import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const VALID_CATEGORIES = [
  'Daily Routine',
  'Job & Interview',
  'Public & Social',
  'Topic / Debate',
  'Vocabulary Practice'
];

const VALID_STYLE_MODES = ['standard', 'casual'];

// Per-user rate limit: max 25 speaking turns per minute
const chatRateMap = new Map();
function allowChatRate(userId) {
  const now = Date.now();
  const key = String(userId);
  const recent = (chatRateMap.get(key) || []).filter((ts) => now - ts < 60_000);
  if (recent.length >= 25) {
    chatRateMap.set(key, recent);
    return false;
  }
  recent.push(now);
  chatRateMap.set(key, recent);
  return true;
}

function sanitizeText(raw, maxLen = 800) {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

async function getOrCreateSettings() {
  let row = await queryOne('SELECT * FROM speaking_partner_settings WHERE id = 1');
  if (!row) {
    await runSql(
      `INSERT IGNORE INTO speaking_partner_settings
        (id, is_free_enabled, free_trial_limit, pricing_mode, session_price, session_duration_mins, pack_messages, ai_provider, ai_model, ai_api_key)
       VALUES (1, 0, 5, 'session_pass', 19.00, 30, 25, 'gemini', 'gemini-2.0-flash', '')`
    );
    row = await queryOne('SELECT * FROM speaking_partner_settings WHERE id = 1');
  }
  return {
    id: 1,
    is_free_enabled: Boolean(row?.is_free_enabled),
    free_trial_limit: Math.max(0, Number(row?.free_trial_limit ?? 5)),
    pricing_mode: row?.pricing_mode === 'message_pack' ? 'message_pack' : 'session_pass',
    session_price: Number(row?.session_price ?? 19),
    session_duration_mins: Math.max(5, Number(row?.session_duration_mins ?? 30)),
    pack_messages: Math.max(1, Number(row?.pack_messages ?? 25)),
    ai_provider: row?.ai_provider === 'openai' ? 'openai' : 'gemini',
    ai_model: row?.ai_model || 'gemini-2.0-flash',
    ai_api_key: row?.ai_api_key || '',
    updated_at: row?.updated_at || null
  };
}

function toPublicSettings(s) {
  return {
    is_free_enabled: s.is_free_enabled,
    free_trial_limit: s.free_trial_limit,
    pricing_mode: s.pricing_mode,
    session_price: s.session_price,
    session_duration_mins: s.session_duration_mins,
    pack_messages: s.pack_messages,
    ai_configured: Boolean(s.ai_api_key || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)
  };
}

async function getOrCreateUsage(userId) {
  let row = await queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [userId]);
  if (!row) {
    await runSql(
      `INSERT IGNORE INTO speaking_partner_usage
        (user_id, free_messages_used, paid_messages_remaining, active_pass_expires_at, total_sessions, total_messages)
       VALUES (?, 0, 0, NULL, 0, 0)`,
      [userId]
    );
    row = await queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [userId]);
  }
  return row;
}

function computeUsageState(usageRow, settings) {
  const freeUsed = Math.max(0, Number(usageRow?.free_messages_used || 0));
  const freeRemaining = Math.max(0, settings.free_trial_limit - freeUsed);
  const paidMessagesRemaining = Math.max(0, Number(usageRow?.paid_messages_remaining || 0));
  const passExpires = usageRow?.active_pass_expires_at ? new Date(usageRow.active_pass_expires_at) : null;
  const now = new Date();
  const hasActivePass = Boolean(passExpires && !Number.isNaN(passExpires.getTime()) && passExpires.getTime() > now.getTime());
  const passMinutesLeft = hasActivePass ? Math.max(1, Math.ceil((passExpires.getTime() - now.getTime()) / 60000)) : 0;

  let accessType = 'locked';
  if (settings.is_free_enabled) accessType = 'global_free';
  else if (hasActivePass) accessType = 'active_pass';
  else if (paidMessagesRemaining > 0) accessType = 'message_pack';
  else if (freeRemaining > 0) accessType = 'free_trial';

  return {
    free_messages_used: freeUsed,
    free_messages_remaining: freeRemaining,
    paid_messages_remaining: paidMessagesRemaining,
    active_pass_expires_at: hasActivePass ? passExpires.toISOString() : null,
    pass_minutes_left: passMinutesLeft,
    total_sessions: Number(usageRow?.total_sessions || 0),
    total_messages: Number(usageRow?.total_messages || 0),
    has_active_access: accessType !== 'locked',
    access_type: accessType
  };
}

// Built-in smart English coach fallback when no external LLM key is configured or API is unreachable
function buildLocalCoachResponse(userText, category, styleMode) {
  const original = userText.trim();
  let corrected = original;
  const reasons = [];

  const rules = [
    [/\bmyself\s+([A-Z][a-z]+)/i, "I'm $1", 'Use "I\'m [Name]" or "My name is [Name]" instead of "Myself [Name]".'],
    [/\bdidn['’]?t\s+went\b/i, "didn't go", 'After "didn\'t", always use the base verb ("go", not "went").'],
    [/\bdidn['’]?t\s+knew\b/i, "didn't know", 'After "didn\'t", use the base verb ("know", not "knew").'],
    [/\bi\s+am\s+having\s+(a|an|two|three|some|many)\b/i, 'I have $1', 'Use simple present "I have" for possession instead of "I am having".'],
    [/\brevert\s+back\b/i, 'get back to you', '"Revert" already means return—use "get back to you" or "reply".'],
    [/\bgoing\s+to\s+market\b/i, 'going to the market', 'Add the article "the" before "market".'],
    [/\bi\s+am\s+agree\b/i, 'I agree', '"Agree" is a verb—say "I agree" rather than "I am agree".'],
    [/\bhe\s+don['’]?t\b/i, "he doesn't", 'Use "doesn\'t" with he/she/it.'],
    [/\bshe\s+don['’]?t\b/i, "she doesn't", 'Use "doesn\'t" with he/she/it.'],
    [/\bmore\s+better\b/i, 'much better', 'Avoid double comparatives—use "much better" instead of "more better".'],
    [/\byesterday\s+i\s+go\b/i, 'Yesterday I went', 'Use past tense "went" when talking about yesterday.'],
    [/\bcan\s+able\s+to\b/i, 'can', 'Use either "can" or "am able to", not both together.']
  ];

  for (const [regex, replacement, reason] of rules) {
    if (regex.test(corrected)) {
      corrected = corrected.replace(regex, replacement);
      reasons.push(reason);
    }
  }

  // Capitalize standalone "i" and first letter
  if (/\bi\b/.test(corrected)) {
    corrected = corrected.replace(/\bi\b/g, 'I');
    if (reasons.length === 0) reasons.push('Always capitalize the pronoun "I".');
  }
  if (/^[a-z]/.test(corrected)) {
    corrected = corrected[0].toUpperCase() + corrected.slice(1);
  }
  if (!/[.!?]$/.test(corrected)) {
    corrected += '.';
  }

  // Apply Casual Spoken & Accent Style reductions
  if (styleMode === 'casual') {
    const casualBefore = corrected;
    const casualRules = [
      [/\bI am going to\s+(the\s+)?market\b/gi, "I'm gonna head to the market", 'In casual spoken English, native speakers say "I\'m gonna head to the market" for a natural flow.'],
      [/\bI am going to\s+(go|do|get|make|take|see|try|buy|work|learn|speak|practice|meet|start|eat|sleep|study|visit|call|watch|play|be|have)\b/gi, "I'm gonna $1", 'In casual spoken English, native speakers shorten "I am going to" to "I\'m gonna".'],
      [/\bgoing to\s+(go|do|get|make|take|see|try|buy|work|learn|speak|practice|meet|start|eat|sleep|study|visit|call|watch|play|be|have)\b/gi, 'gonna $1', 'Native speakers naturally reduce "going to + verb" to "gonna" in everyday speech.'],
      [/\bwant to\b/gi, 'wanna', 'In relaxed conversation, "want to" flows smoothly as "wanna".'],
      [/\bhave to\b/gi, 'gotta', 'Native speakers often shorten "have to" to "gotta" for natural rhythm.'],
      [/\bkind of\b/gi, 'kinda', '"Kind of" is commonly shortened to "kinda" in casual speech.'],
      [/\blet me\b/gi, 'lemme', '"Let me" blends into "lemme" in fast, natural conversation.'],
      [/\bI am\b/g, "I'm", 'Using contractions like "I\'m" makes your spoken English sound relaxed and fluent.'],
      [/\bdo not\b/gi, "don't", 'Contractions like "don\'t" make spoken English sound much more natural.']
    ];
    for (const [regex, replacement, reason] of casualRules) {
      if (regex.test(corrected)) {
        corrected = corrected.replace(regex, replacement);
        if (!reasons.includes(reason)) reasons.push(reason);
      }
    }
    if (corrected !== casualBefore && reasons.length === 0) {
      reasons.push('Using natural contractions and reductions makes your spoken flow sound effortless.');
    }
  }

  const normalizedOrig = original.replace(/[.!?]+$/, '').trim().toLowerCase();
  const normalizedCorr = corrected.replace(/[.!?]+$/, '').trim().toLowerCase();
  const hasError = normalizedOrig !== normalizedCorr;

  const followUps = {
    'Daily Routine': [
      "That sounds like a productive part of your day! What's one habit you'd love to add to your morning routine?",
      'Nice! How do you usually unwind in the evening after a busy day?'
    ],
    'Job & Interview': [
      'Great point! If an interviewer asked you to share a real example of that skill, how would you describe it?',
      'That shows strong clarity. What role or career milestone are you aiming for over the next 12 months?'
    ],
    'Public & Social': [
      'Well expressed! How do you usually break the ice when meeting someone new at an event?',
      'Love that energy! Have you had to speak in front of a group recently—how did it feel?'
    ],
    'Topic / Debate': [
      'Interesting perspective! What would you say to someone who holds the opposite view?',
      'Strong argument! Can you think of one real-world example that supports your point?'
    ],
    'Vocabulary Practice': [
      'Awesome effort! Try using the word "articulate" or "consistent" in your next sentence—how would you frame it?',
      'Well done! Can you rephrase that idea using one stronger verb or adjective?'
    ]
  };

  const prompts = followUps[category] || followUps['Daily Routine'];
  const followUp = prompts[original.length % prompts.length];
  const toneLead =
    styleMode === 'casual'
      ? hasError
        ? "Nice try! You're getting really natural with your flow."
        : 'Awesome—that sounded super smooth and natural!'
      : hasError
      ? 'Good effort! That small polish makes your sentence much clearer.'
      : 'Spot on! Your grammar and phrasing are clean and confident.';

  return {
    has_error: hasError,
    say_like_this: hasError ? corrected : original,
    correction_reason: hasError
      ? reasons[0] || 'This phrasing sounds clearer and more natural in English.'
      : 'Your sentence is already clear and natural.',
    ai_reply: `${toneLead} ${followUp}`
  };
}

async function generateAiCoachReply({ userText, category, styleMode, history, settings }) {
  const apiKey = (settings.ai_api_key || '').trim() ||
    (settings.ai_provider === 'openai' ? process.env.OPENAI_API_KEY : process.env.GEMINI_API_KEY) ||
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    '';

  if (!apiKey) {
    return buildLocalCoachResponse(userText, category, styleMode);
  }

  const styleInstruction =
    styleMode === 'casual'
      ? 'Style Mode: Casual Spoken & Accent Style. Teach modern, natural spoken English using authentic contractions and reductions (such as "gonna", "wanna", "gotta", "kinda", "lemme") whenever natural, and briefly explain how native speakers shorten phrases.'
      : 'Style Mode: Standard / Normal English. Teach clean, grammatically complete, formal/neutral English without slang or informal reductions.';

  const systemPrompt = [
    'You are the Fluent Personality AI English Speaking Coach.',
    `Active Category: ${category}.`,
    styleInstruction,
    'Always respond with STRICT valid JSON (no markdown fences, no extra text) with EXACTLY these 4 keys:',
    '1. "has_error" (boolean): true if the user sentence has any grammar mistake, awkward Indian-English literal translation, or can be phrased more naturally for the selected Style Mode; false if already natural and accurate.',
    '2. "say_like_this" (string): the corrected or more natural version of what the user tried to say.',
    '3. "correction_reason" (string): a brief, friendly 1-line explanation of why the change sounds better (or positive praise if has_error is false).',
    '4. "ai_reply" (string): a warm, natural conversational reply to the user plus ONE engaging follow-up question related to the selected Category.'
  ].join('\n');

  const recentTurns = (history || []).slice(-6).map((h) => `User: ${h.user_text}\nCoach: ${h.ai_reply}`).join('\n');
  const userPrompt = recentTurns
    ? `Recent conversation:\n${recentTurns}\n\nLatest User Message: "${userText}"`
    : `User Message: "${userText}"`;

  try {
    let rawJsonText = '';
    if (settings.ai_provider === 'openai') {
      const model = settings.ai_model || 'gpt-4o-mini';
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.5,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        }),
        signal: AbortSignal.timeout(18000)
      });
      if (!resp.ok) throw new Error(`OpenAI HTTP ${resp.status}`);
      const data = await resp.json();
      rawJsonText = data?.choices?.[0]?.message?.content || '';
    } else {
      const model = settings.ai_model || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.5,
            responseMimeType: 'application/json'
          }
        }),
        signal: AbortSignal.timeout(18000)
      });
      if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
      const data = await resp.json();
      rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    const cleaned = rawJsonText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (typeof parsed.ai_reply === 'string' && parsed.ai_reply.trim()) {
      return {
        has_error: Boolean(parsed.has_error),
        say_like_this: String(parsed.say_like_this || userText).trim(),
        correction_reason: String(parsed.correction_reason || '').trim(),
        ai_reply: String(parsed.ai_reply).trim()
      };
    }
  } catch (err) {
    console.warn('AI Speaking Partner LLM fallback triggered:', err.message);
  }

  return buildLocalCoachResponse(userText, category, styleMode);
}

// GET /api/speaking-partner/status — Public settings + User trial/pass/wallet + recent history
router.get('/status', optionalAuth, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const publicSettings = toPublicSettings(settings);

    if (!req.user) {
      return res.json({
        authenticated: false,
        settings: publicSettings,
        usage: null,
        wallet_balance: 0,
        history: []
      });
    }

    const usageRow = await getOrCreateUsage(req.user.id);
    const usage = computeUsageState(usageRow, settings);
    const history = await queryAll(
      `SELECT id, category, style_mode, user_text, has_error, corrected_text, correction_reason, ai_reply, created_at
       FROM speaking_partner_logs
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 30`,
      [req.user.id]
    );

    res.json({
      authenticated: true,
      settings: publicSettings,
      usage,
      wallet_balance: Number(req.user.wallet_balance || 0),
      history: history.reverse().map((h) => ({
        ...h,
        has_error: Boolean(h.has_error),
        say_like_this: h.corrected_text || h.user_text
      }))
    });
  } catch (err) {
    console.error('Speaking partner status error:', err);
    res.status(500).json({ error: 'Failed to load AI Speaking Partner status.' });
  }
});

// POST /api/speaking-partner/chat — Strict Correction-First AI Conversation Endpoint
router.post('/chat', requireAuth, async (req, res) => {
  try {
    if (!allowChatRate(req.user.id)) {
      return res.status(429).json({ error: 'Too many messages sent quickly. Please wait a few seconds.' });
    }

    const userText = sanitizeText(req.body?.message || req.body?.user_text, 700);
    if (userText.length < 2) {
      return res.status(400).json({ error: 'Please speak or type at least a short phrase.' });
    }

    const category = VALID_CATEGORIES.includes(req.body?.category) ? req.body.category : 'Daily Routine';
    const styleMode = VALID_STYLE_MODES.includes(req.body?.style_mode) ? req.body.style_mode : 'standard';

    const settings = await getOrCreateSettings();
    const usageRow = await getOrCreateUsage(req.user.id);
    const usageState = computeUsageState(usageRow, settings);

    if (!usageState.has_active_access) {
      return res.status(402).json({
        code: 'TRIAL_EXHAUSTED',
        error: 'Your free trial messages are complete. Unlock access using your Website Wallet to continue practicing!',
        settings: toPublicSettings(settings),
        usage: usageState,
        wallet_balance: Number(req.user.wallet_balance || 0)
      });
    }

    const recentHistory = await queryAll(
      'SELECT user_text, ai_reply FROM speaking_partner_logs WHERE user_id = ? ORDER BY id DESC LIMIT 6',
      [req.user.id]
    );

    const coach = await generateAiCoachReply({
      userText,
      category,
      styleMode,
      history: recentHistory.reverse(),
      settings
    });

    // Record usage & conversation log
    if (usageState.access_type === 'free_trial') {
      await runSql(
        `UPDATE speaking_partner_usage
         SET free_messages_used = free_messages_used + 1,
             total_messages = total_messages + 1,
             total_sessions = CASE WHEN total_sessions = 0 THEN 1 ELSE total_sessions END,
             last_active_at = NOW()
         WHERE user_id = ?`,
        [req.user.id]
      );
    } else if (usageState.access_type === 'message_pack') {
      await runSql(
        `UPDATE speaking_partner_usage
         SET paid_messages_remaining = GREATEST(0, paid_messages_remaining - 1),
             total_messages = total_messages + 1,
             last_active_at = NOW()
         WHERE user_id = ?`,
        [req.user.id]
      );
    } else {
      await runSql(
        `UPDATE speaking_partner_usage
         SET total_messages = total_messages + 1,
             total_sessions = CASE WHEN total_sessions = 0 THEN 1 ELSE total_sessions END,
             last_active_at = NOW()
         WHERE user_id = ?`,
        [req.user.id]
      );
    }

    const { lastInsertRowid } = await runSql(
      `INSERT INTO speaking_partner_logs
        (user_id, category, style_mode, user_text, has_error, corrected_text, correction_reason, ai_reply)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        category,
        styleMode,
        userText,
        coach.has_error ? 1 : 0,
        coach.say_like_this,
        coach.correction_reason,
        coach.ai_reply
      ]
    );

    const updatedUsageRow = await getOrCreateUsage(req.user.id);
    const updatedUsage = computeUsageState(updatedUsageRow, settings);

    res.json({
      id: lastInsertRowid,
      category,
      style_mode: styleMode,
      user_text: userText,
      has_error: coach.has_error,
      say_like_this: coach.say_like_this,
      correction_reason: coach.correction_reason,
      ai_reply: coach.ai_reply,
      created_at: new Date().toISOString(),
      usage: updatedUsage,
      settings: toPublicSettings(settings),
      wallet_balance: Number(req.user.wallet_balance || 0)
    });
  } catch (err) {
    console.error('Speaking partner chat error:', err);
    res.status(500).json({ error: 'Could not generate AI reply. Please try again.' });
  }
});

// POST /api/speaking-partner/unlock — Deduct from Website Wallet & unlock pass/pack
router.post('/unlock', requireAuth, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    if (settings.is_free_enabled) {
      const usageRow = await getOrCreateUsage(req.user.id);
      return res.json({
        unlocked: true,
        freeMode: true,
        message: 'AI Speaking Partner is currently Free for all learners!',
        usage: computeUsageState(usageRow, settings),
        wallet_balance: Number(req.user.wallet_balance || 0)
      });
    }

    const price = Number(settings.session_price || 19);
    const result = await withTransaction(async (tx) => {
      const userRow = await tx.queryOne('SELECT id, wallet_balance FROM users WHERE id = ? FOR UPDATE', [req.user.id]);
      const currentBalance = Number(userRow?.wallet_balance || 0);

      if (currentBalance < price) {
        const err = new Error('Insufficient Wallet Balance. Please recharge your wallet to continue.');
        err.statusCode = 402;
        err.payload = {
          code: 'INSUFFICIENT_WALLET',
          required: price,
          wallet_balance: currentBalance,
          shortfall: Number((price - currentBalance).toFixed(2))
        };
        throw err;
      }

      const nextBalance = Number((currentBalance - price).toFixed(2));
      await tx.runSql('UPDATE users SET wallet_balance = ? WHERE id = ?', [nextBalance, req.user.id]);

      const desc =
        settings.pricing_mode === 'message_pack'
          ? `AI Speaking Partner — ${settings.pack_messages} Messages Pack`
          : `AI Speaking Partner — ${settings.session_duration_mins} Min Pass`;

      await tx.runSql(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, source, description, reference_id)
         VALUES (?, 'debit', ?, ?, 'speaking_partner', ?, ?)`,
        [req.user.id, price, nextBalance, desc, `SP-${Date.now()}`]
      );

      await tx.runSql(
        `INSERT IGNORE INTO speaking_partner_usage (user_id, free_messages_used, paid_messages_remaining, active_pass_expires_at, total_sessions, total_messages)
         VALUES (?, 0, 0, NULL, 0, 0)`,
        [req.user.id]
      );

      if (settings.pricing_mode === 'message_pack') {
        await tx.runSql(
          `UPDATE speaking_partner_usage
           SET paid_messages_remaining = paid_messages_remaining + ?,
               total_sessions = total_sessions + 1,
               last_active_at = NOW()
           WHERE user_id = ?`,
          [settings.pack_messages, req.user.id]
        );
      } else {
        await tx.runSql(
          `UPDATE speaking_partner_usage
           SET active_pass_expires_at = DATE_ADD(GREATEST(COALESCE(active_pass_expires_at, NOW()), NOW()), INTERVAL ? MINUTE),
               total_sessions = total_sessions + 1,
               last_active_at = NOW()
           WHERE user_id = ?`,
          [settings.session_duration_mins, req.user.id]
        );
      }

      const updatedUsageRow = await tx.queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [req.user.id]);
      return { nextBalance, updatedUsageRow, desc };
    });

    res.json({
      unlocked: true,
      message: `Unlocked! ₹${price} deducted from your Wallet (${result.desc}).`,
      wallet_balance: result.nextBalance,
      usage: computeUsageState(result.updatedUsageRow, settings)
    });
  } catch (err) {
    if (err.statusCode === 402 && err.payload) {
      return res.status(402).json({ error: err.message, ...err.payload });
    }
    console.error('Speaking partner unlock error:', err);
    res.status(500).json({ error: 'Failed to unlock AI Speaking Partner access.' });
  }
});

// GET /api/speaking-partner/wallet — User Wallet Balance & Transactions
router.get('/wallet', requireAuth, async (req, res) => {
  try {
    const userRow = await queryOne('SELECT wallet_balance FROM users WHERE id = ?', [req.user.id]);
    const transactions = await queryAll(
      `SELECT id, type, amount, balance_after, source, description, reference_id, created_at
       FROM wallet_transactions
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 30`,
      [req.user.id]
    );
    res.json({
      wallet_balance: Number(userRow?.wallet_balance || 0),
      transactions: transactions.map((t) => ({
        ...t,
        amount: Number(t.amount || 0),
        balance_after: Number(t.balance_after || 0)
      }))
    });
  } catch (err) {
    console.error('Get wallet error:', err);
    res.status(500).json({ error: 'Failed to load wallet.' });
  }
});

// POST /api/speaking-partner/wallet/recharge — Recharge Website Wallet
router.post('/wallet/recharge', requireAuth, async (req, res) => {
  try {
    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount < 10 || amount > 10000) {
      return res.status(400).json({ error: 'Recharge amount must be between ₹10 and ₹10,000.' });
    }

    const referenceId = sanitizeText(req.body?.reference_id || `WAL-${Date.now()}`, 80);
    const result = await withTransaction(async (tx) => {
      const userRow = await tx.queryOne('SELECT wallet_balance FROM users WHERE id = ? FOR UPDATE', [req.user.id]);
      const nextBalance = Number((Number(userRow?.wallet_balance || 0) + amount).toFixed(2));
      await tx.runSql('UPDATE users SET wallet_balance = ? WHERE id = ?', [nextBalance, req.user.id]);
      await tx.runSql(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, source, description, reference_id)
         VALUES (?, 'credit', ?, ?, 'wallet_recharge', ?, ?)`,
        [req.user.id, amount, nextBalance, `Wallet Recharge (₹${amount})`, referenceId]
      );
      return nextBalance;
    });

    res.status(201).json({
      recharged: true,
      amount,
      wallet_balance: result,
      message: `₹${amount} added to your Website Wallet!`
    });
  } catch (err) {
    console.error('Wallet recharge error:', err);
    res.status(500).json({ error: 'Failed to recharge wallet.' });
  }
});

// --- ADMIN ENDPOINTS ---

router.get('/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();

    const sessionsRow = await queryOne('SELECT COALESCE(SUM(total_sessions), 0) AS total_sessions, COALESCE(SUM(total_messages), 0) AS total_messages FROM speaking_partner_usage');
    const activeTodayRow = await queryOne(
      'SELECT COUNT(DISTINCT user_id) AS active_today FROM speaking_partner_logs WHERE DATE(created_at) = CURDATE()'
    );
    const revenueRow = await queryOne(
      "SELECT COALESCE(SUM(amount), 0) AS total_revenue, COUNT(*) AS paid_unlocks FROM wallet_transactions WHERE source = 'speaking_partner' AND type = 'debit'"
    );
    const recentTx = await queryAll(
      `SELECT wt.id, wt.user_id, u.name AS user_name, u.email AS user_email, wt.type, wt.amount, wt.balance_after, wt.source, wt.description, wt.created_at
       FROM wallet_transactions wt
       LEFT JOIN users u ON u.id = wt.user_id
       WHERE wt.source IN ('speaking_partner', 'wallet_recharge', 'admin_credit')
       ORDER BY wt.id DESC
       LIMIT 20`
    );

    res.json({
      settings,
      analytics: {
        total_sessions: Number(sessionsRow?.total_sessions || 0),
        total_messages: Number(sessionsRow?.total_messages || 0),
        active_learners_today: Number(activeTodayRow?.active_today || 0),
        total_wallet_revenue: Number(revenueRow?.total_revenue || 0),
        paid_unlocks: Number(revenueRow?.paid_unlocks || 0),
        recent_transactions: recentTx.map((t) => ({
          ...t,
          amount: Number(t.amount || 0),
          balance_after: Number(t.balance_after || 0)
        }))
      }
    });
  } catch (err) {
    console.error('Admin get speaking partner settings error:', err);
    res.status(500).json({ error: 'Failed to load AI Speaking Partner admin settings.' });
  }
});

router.put('/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const current = await getOrCreateSettings();
    const body = req.body || {};

    const nextFree = body.is_free_enabled !== undefined ? (body.is_free_enabled ? 1 : 0) : (current.is_free_enabled ? 1 : 0);
    const nextTrial =
      body.free_trial_limit !== undefined ? Math.max(0, Math.min(500, Math.round(Number(body.free_trial_limit)))) : current.free_trial_limit;
    const nextPricingMode =
      body.pricing_mode === 'message_pack' || body.pricing_mode === 'session_pass' ? body.pricing_mode : current.pricing_mode;
    const nextPrice =
      body.session_price !== undefined ? Math.max(1, Math.min(5000, Number(body.session_price))) : current.session_price;
    const nextDuration =
      body.session_duration_mins !== undefined
        ? Math.max(5, Math.min(1440, Math.round(Number(body.session_duration_mins))))
        : current.session_duration_mins;
    const nextPack =
      body.pack_messages !== undefined ? Math.max(1, Math.min(1000, Math.round(Number(body.pack_messages)))) : current.pack_messages;
    const nextProvider = body.ai_provider === 'openai' ? 'openai' : body.ai_provider === 'gemini' ? 'gemini' : current.ai_provider;
    const nextModel = body.ai_model !== undefined ? sanitizeText(body.ai_model, 120) || 'gemini-2.0-flash' : current.ai_model;
    const nextKey = body.ai_api_key !== undefined ? String(body.ai_api_key || '').trim() : current.ai_api_key;

    await runSql(
      `UPDATE speaking_partner_settings
       SET is_free_enabled = ?, free_trial_limit = ?, pricing_mode = ?, session_price = ?,
           session_duration_mins = ?, pack_messages = ?, ai_provider = ?, ai_model = ?, ai_api_key = ?
       WHERE id = 1`,
      [nextFree, nextTrial, nextPricingMode, nextPrice, nextDuration, nextPack, nextProvider, nextModel, nextKey]
    );

    const updated = await getOrCreateSettings();
    res.json({ settings: updated, message: 'AI Speaking Partner settings saved to MySQL!' });
  } catch (err) {
    console.error('Admin update speaking partner settings error:', err);
    res.status(500).json({ error: 'Failed to update AI Speaking Partner settings.' });
  }
});

router.post('/admin/wallet-credit', requireAuth, requireAdmin, async (req, res) => {
  try {
    const email = sanitizeText(req.body?.email, 191).toLowerCase();
    const amount = Number(req.body?.amount || 0);
    const note = sanitizeText(req.body?.note || 'Admin Wallet Credit', 180);

    if (!email || !Number.isFinite(amount) || amount <= 0 || amount > 50000) {
      return res.status(400).json({ error: 'Valid user email and positive amount are required.' });
    }

    const target = await queryOne('SELECT id, name, email FROM users WHERE LOWER(email) = ?', [email]);
    if (!target) {
      return res.status(404).json({ error: `No user found with email: ${email}` });
    }

    const nextBalance = await withTransaction(async (tx) => {
      const u = await tx.queryOne('SELECT wallet_balance FROM users WHERE id = ? FOR UPDATE', [target.id]);
      const updated = Number((Number(u?.wallet_balance || 0) + amount).toFixed(2));
      await tx.runSql('UPDATE users SET wallet_balance = ? WHERE id = ?', [updated, target.id]);
      await tx.runSql(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, source, description, reference_id)
         VALUES (?, 'credit', ?, ?, 'admin_credit', ?, ?)`,
        [target.id, amount, updated, note, `ADM-${Date.now()}`]
      );
      return updated;
    });

    res.json({
      credited: true,
      user: { id: target.id, name: target.name, email: target.email, wallet_balance: nextBalance },
      message: `Credited ₹${amount} to ${target.name}'s wallet (New balance: ₹${nextBalance}).`
    });
  } catch (err) {
    console.error('Admin wallet credit error:', err);
    res.status(500).json({ error: 'Failed to credit wallet.' });
  }
});

export default router;
