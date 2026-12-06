import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';
import { getGatewayAdapter } from '../services/paymentGateways.js';

const router = express.Router();

const VALID_CATEGORIES = [
  'Daily Routine',
  'Job & Interview',
  'Public & Social',
  'Topic & Debate',
  'Topic / Debate',
  'Vocabulary Practice'
];

const VALID_STYLE_MODES = ['standard', 'casual'];
const VALID_LEVELS = ['Beginner', 'Intermediate', 'Pro'];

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

function formatDateDdMmmYyyy(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function getPaymentSettingsMap() {
  const rows = await queryAll("SELECT `key`, `value` FROM site_settings WHERE `key` LIKE 'payment_%'");
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    provider: map.payment_provider || 'razorpay',
    custom_label: map.payment_custom_label || '',
    endpoint_url: map.payment_endpoint_url || '',
    enabled: map.payment_enabled !== 'false',
    sandbox_mode: map.payment_sandbox_mode !== 'false',
    key_id: map.payment_key_id || '',
    secret_key: map.payment_secret_key || '',
    webhook_secret: map.payment_webhook_secret || ''
  };
}

/**
 * Strictly checks whether a REAL, LIVE (non-sandbox) payment gateway is connected.
 * Never allows fake/sandbox auto-approval for paid subscriptions.
 */
function isRealPaymentGatewayLive(pg) {
  if (!pg || !pg.enabled || pg.sandbox_mode) return false;
  const adapter = getGatewayAdapter(pg.provider);
  if (!adapter || !adapter.isConfigured(pg)) return false;
  if (pg.provider === 'razorpay') {
    return Boolean(pg.key_id && pg.secret_key && !/^rzp_test_/i.test(pg.key_id));
  }
  return Boolean(pg.endpoint_url);
}

async function getOrCreateSettings() {
  let row = await queryOne('SELECT * FROM speaking_partner_settings WHERE id = 1');
  if (!row) {
    await runSql(
      `INSERT IGNORE INTO speaking_partner_settings
        (id, is_free_enabled, free_trial_limit, pricing_mode, session_price, unlock_price, ai_provider, ai_model, ai_api_key, tts_api_key)
       VALUES (1, 0, 5, 'six_month_plan', 199.00, 199.00, 'gemini', 'gemini-2.0-flash', '', '')`
    );
    row = await queryOne('SELECT * FROM speaking_partner_settings WHERE id = 1');
  }
  const planPrice = Number(row?.unlock_price ?? row?.session_price ?? 199);
  return {
    id: 1,
    is_free_enabled: Boolean(row?.is_free_enabled),
    free_trial_limit: Math.max(0, Number(row?.free_trial_limit ?? 5)),
    unlock_price: planPrice,
    plan_months: 6,
    ai_provider: row?.ai_provider === 'openai' ? 'openai' : 'gemini',
    ai_model: row?.ai_model || 'gemini-2.0-flash',
    ai_api_key: row?.ai_api_key || '',
    tts_api_key: row?.tts_api_key || '',
    updated_at: row?.updated_at || null
  };
}

function toPublicSettings(s, paymentGatewayLive = false) {
  return {
    is_free_enabled: s.is_free_enabled,
    free_trial_limit: s.free_trial_limit,
    unlock_price: s.unlock_price,
    plan_months: 6,
    payment_gateway_live: Boolean(paymentGatewayLive),
    ai_configured: Boolean(s.ai_api_key || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    cloud_tts_configured: Boolean(s.tts_api_key)
  };
}

async function getOrCreateUsage(userId) {
  let row = await queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [userId]);
  if (!row) {
    await runSql(
      `INSERT IGNORE INTO speaking_partner_usage
        (user_id, free_messages_used, paid_messages_remaining, is_unlocked, unlocked_at, subscription_expires_at, total_sessions, total_messages)
       VALUES (?, 0, 0, 0, NULL, NULL, 0, 0)`,
      [userId]
    );
    row = await queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [userId]);
  }
  return row;
}

function computeUsageState(usageRow, settings) {
  const freeUsed = Math.max(0, Number(usageRow?.free_messages_used || 0));
  const freeRemaining = Math.max(0, settings.free_trial_limit - freeUsed);
  const subExpiry = usageRow?.subscription_expires_at ? new Date(usageRow.subscription_expires_at) : null;
  const hasValidSubDate = Boolean(subExpiry && !Number.isNaN(subExpiry.getTime()));
  const isSubscriptionActive = Boolean(hasValidSubDate && subExpiry.getTime() > Date.now());
  const isSubscriptionExpired = Boolean(hasValidSubDate && subExpiry.getTime() <= Date.now());

  let accessType = 'locked';
  if (settings.is_free_enabled) accessType = 'global_free';
  else if (isSubscriptionActive) accessType = 'subscription_active';
  else if (freeRemaining > 0) accessType = 'free_trial';

  return {
    free_messages_used: freeUsed,
    free_messages_remaining: freeRemaining,
    remaining_free_turns: freeRemaining,
    subscription_active: isSubscriptionActive,
    subscription_expired: isSubscriptionExpired,
    subscription_expires_at: hasValidSubDate ? subExpiry.toISOString() : null,
    valid_till_label: hasValidSubDate ? formatDateDdMmmYyyy(subExpiry) : '',
    total_sessions: Number(usageRow?.total_sessions || 0),
    total_messages: Number(usageRow?.total_messages || 0),
    has_active_access: accessType !== 'locked',
    access_type: accessType
  };
}

// Built-in 3-step English coach fallback (used only when no external API key is configured yet)
function buildLocalCoachResponse(userText, category, styleMode, level = 'Intermediate') {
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

  if (styleMode === 'casual') {
    const casualBefore = corrected;
    const casualRules = [
      [/\bI am going to\s+(the\s+)?market\b/gi, "I'm gonna head to the market", 'In casual spoken English, native speakers say "I\'m gonna head to the market" for natural flow.'],
      [/\bI am going to\s+(go|do|get|make|take|see|try|buy|work|learn|speak|practice|meet|start|eat|sleep|study|visit|call|watch|play|be|have)\b/gi, "I'm gonna $1", 'In casual spoken English, "I am going to" naturally shortens to "I\'m gonna".'],
      [/\bgoing to\s+(go|do|get|make|take|see|try|buy|work|learn|speak|practice|meet|start|eat|sleep|study|visit|call|watch|play|be|have)\b/gi, 'gonna $1', 'Native speakers reduce "going to + verb" to "gonna" in relaxed speech.'],
      [/\bwant to\b/gi, 'wanna', 'In casual conversation, "want to" blends smoothly into "wanna".'],
      [/\bhave to\b/gi, 'gotta', 'Native speakers often shorten "have to" to "gotta" for natural rhythm.'],
      [/\bkind of\b/gi, 'kinda', '"Kind of" is commonly shortened to "kinda" in casual speech.'],
      [/\blet me\b/gi, 'lemme', '"Let me" flows as "lemme" in everyday spoken English.'],
      [/\bI am\b/g, "I'm", 'Using contractions like "I\'m" makes your spoken English sound effortless.'],
      [/\bdo not\b/gi, "don't", 'Contractions like "don\'t" make everyday speech much smoother.']
    ];
    for (const [regex, replacement, reason] of casualRules) {
      if (regex.test(corrected)) {
        corrected = corrected.replace(regex, replacement);
        if (!reasons.includes(reason)) reasons.push(reason);
      }
    }
    if (corrected !== casualBefore && reasons.length === 0) {
      reasons.push('Natural contractions and reductions make your spoken English sound relaxed and confident.');
    }
  }

  const normalizedOrig = original.replace(/[.!?]+$/, '').trim().toLowerCase();
  const normalizedCorr = corrected.replace(/[.!?]+$/, '').trim().toLowerCase();
  const hasError = normalizedOrig !== normalizedCorr;

  const normCat = category === 'Topic / Debate' ? 'Topic & Debate' : category;
  const suggestionsByLevel = {
    Beginner:
      'Keep it short and clear: state your main action first, then add time or place at the end (e.g., "I wake up at 7 AM and go for a walk.").',
    Intermediate:
      'Add one small detail or reason using "because" or "so" to sound more conversational and fluent (e.g., "..., because it helps me stay focused.").',
    Pro:
      'Lead with your core point, then frame the impact or personal takeaway using expressive verbs or natural idioms to sound executive and engaging.'
  };

  const levelFollowUps = {
    Beginner: {
      'Daily Routine': 'Very good! What do you do after that?',
      'Job & Interview': 'Nice job! What kind of work do you enjoy most?',
      'Public & Social': 'Good! Do you enjoy meeting new people?',
      'Topic & Debate': 'Clear answer! Why do you feel that way?',
      'Vocabulary Practice': 'Well done! Can you make one more short sentence?'
    },
    Intermediate: {
      'Daily Routine': 'That sounds like a solid routine! What is one habit you want to build this month?',
      'Job & Interview': 'Great point! Can you share a real example of how you used that skill?',
      'Public & Social': 'Well expressed! How do you usually start a conversation with someone new?',
      'Topic & Debate': 'Interesting view! How would you reply to someone who disagrees with you?',
      'Vocabulary Practice': 'Nice work! Try using "consistent" or "confident" in your next sentence.'
    },
    Pro: {
      'Daily Routine': 'Sharp and articulate! How do you protect your peak-focus hours when your schedule gets hectic?',
      'Job & Interview': 'Compelling framing! If pressed on measurable impact, which concrete outcome would you highlight first?',
      'Public & Social': 'Effortless poise! What storytelling technique helps you hold a room\'s attention right away?',
      'Topic & Debate': 'Nuanced argument! What is the strongest counter-argument to your stance, and how would you dismantle it?',
      'Vocabulary Practice': 'Polished delivery! Try weaving an idiom like "hit the ground running" or "silver lining" into your next reply.'
    }
  };

  const followUp =
    levelFollowUps[level]?.[normCat] || levelFollowUps.Intermediate[normCat] || levelFollowUps.Intermediate['Daily Routine'];

  return {
    has_error: hasError,
    say_like_this: hasError ? corrected : original,
    correction_reason: hasError
      ? reasons[0] || 'This phrasing sounds clearer and more natural in English.'
      : 'Your sentence is already clear and accurate!',
    how_to_say_suggestion: suggestionsByLevel[level] || suggestionsByLevel.Intermediate,
    ai_reply: followUp
  };
}

async function generateAiCoachReply({ userText, category, styleMode, level, history, settings }) {
  const apiKey = (settings.ai_api_key || '').trim() ||
    (settings.ai_provider === 'openai' ? process.env.OPENAI_API_KEY : process.env.GEMINI_API_KEY) ||
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    '';

  if (!apiKey) {
    return {
      ...buildLocalCoachResponse(userText, category, styleMode, level),
      ai_notice: 'Built-in Coach active. Add a Gemini or OpenAI API key in Admin → AI Speaking Partner for full AI responses.'
    };
  }

  const levelInstruction =
    level === 'Beginner'
      ? 'Learner Level: Beginner. Use very simple, short English sentences, gentle corrections, and slow, clear questions.'
      : level === 'Pro'
      ? 'Learner Level: Pro. Use fluent, expressive, articulate English and give idiom, nuance, and natural phrasing feedback.'
      : 'Learner Level: Intermediate. Use everyday natural English with clear grammar and phrasing improvements.';

  const styleInstruction =
    styleMode === 'casual'
      ? 'Style Mode: Casual / Accent Style. Teach modern, natural spoken English using authentic contractions and reductions (such as "gonna", "wanna", "gotta", "kinda", "lemme") whenever natural, and briefly explain how native speakers shorten phrases.'
      : 'Style Mode: Normal English. Teach clean, grammatically complete, formal/neutral English without slang or informal reductions.';

  const systemPrompt = [
    'You are the Fluent Personality AI English Speaking Coach.',
    `Active Category: ${category}.`,
    levelInstruction,
    styleInstruction,
    'Always respond with STRICT valid JSON (no markdown fences, no extra text) with EXACTLY these 5 keys in this strict 3-step teaching flow:',
    '1. "has_error" (boolean): true if the user sentence has any grammar mistake or awkward phrasing for the selected Level & Style Mode; false if already natural and accurate.',
    '2. "say_like_this" (string): Step 1 (Correction / "Aise Bolo") — the corrected or more natural version of what the user tried to say.',
    '3. "correction_reason" (string): Brief, friendly 1-line explanation of why the corrected version is better.',
    '4. "how_to_say_suggestion" (string): Step 2 (Suggestion / "Kaise Bataya Jaye") — a practical, concrete 1-2 line suggestion on how to express or explain that idea clearly and naturally in real conversation.',
    '5. "ai_reply" (string): Step 3 (Reply) — a warm, natural conversational reply to what the user meant + ONE engaging follow-up question related to the selected Category.'
  ].join('\n');

  const recentTurns = (history || []).slice(-6).map((h) => `User: ${h.user_text}\nCoach: ${h.ai_reply}`).join('\n');
  const userPrompt = recentTurns
    ? `Recent conversation:\n${recentTurns}\n\nLatest User Message: "${userText}"`
    : `User Message: "${userText}"`;

  let rawJsonText = '';
  if (settings.ai_provider === 'openai') {
    const model = settings.ai_model || 'gpt-4o-mini';
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      }),
      signal: AbortSignal.timeout(20000)
    });
    if (resp.status === 401 || resp.status === 403) {
      const err = new Error('AI API key is invalid or unauthorized. Please update the API key in Admin → AI Speaking Partner.');
      err.statusCode = 502;
      throw err;
    }
    if (resp.status === 429) {
      const err = new Error('AI API rate limit reached. Please wait a moment and try again.');
      err.statusCode = 429;
      throw err;
    }
    if (!resp.ok) {
      const err = new Error(`AI service returned HTTP ${resp.status}. Please try again shortly.`);
      err.statusCode = 502;
      throw err;
    }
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
        generationConfig: { temperature: 0.5, responseMimeType: 'application/json' }
      }),
      signal: AbortSignal.timeout(20000)
    });
    if (resp.status === 400 || resp.status === 401 || resp.status === 403) {
      const err = new Error('Gemini API key is invalid or restricted. Please check your API key in Admin → AI Speaking Partner.');
      err.statusCode = 502;
      throw err;
    }
    if (resp.status === 429) {
      const err = new Error('Gemini API quota/rate limit reached. Please wait a moment and try again.');
      err.statusCode = 429;
      throw err;
    }
    if (!resp.ok) {
      const err = new Error(`AI service returned HTTP ${resp.status}. Please try again shortly.`);
      err.statusCode = 502;
      throw err;
    }
    const data = await resp.json();
    rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  const cleaned = rawJsonText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (typeof parsed.ai_reply !== 'string' || !parsed.ai_reply.trim()) {
    const err = new Error('AI returned an unexpected response format. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  return {
    has_error: Boolean(parsed.has_error),
    say_like_this: String(parsed.say_like_this || userText).trim(),
    correction_reason: String(parsed.correction_reason || '').trim(),
    how_to_say_suggestion: String(
      parsed.how_to_say_suggestion || 'Speak calmly in complete thoughts and add one example to make your point clear.'
    ).trim(),
    ai_reply: String(parsed.ai_reply).trim(),
    ai_notice: ''
  };
}

// GET /api/speaking-partner/status — Auto-initializes usage record + returns accurate remaining_free_turns & payment status
router.get('/status', optionalAuth, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const pg = await getPaymentSettingsMap();
    const gatewayLive = isRealPaymentGatewayLive(pg);
    const publicSettings = toPublicSettings(settings, gatewayLive);

    if (!req.user) {
      return res.json({
        authenticated: false,
        settings: publicSettings,
        usage: null,
        history: []
      });
    }

    const usageRow = await getOrCreateUsage(req.user.id);
    const usage = computeUsageState(usageRow, settings);
    const history = await queryAll(
      `SELECT id, category, style_mode, level, user_text, has_error, corrected_text, correction_reason, suggestion_text, ai_reply, created_at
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
      history: history.reverse().map((h) => ({
        ...h,
        level: h.level || 'Intermediate',
        has_error: Boolean(h.has_error),
        say_like_this: h.corrected_text || h.user_text,
        how_to_say_suggestion: h.suggestion_text || ''
      }))
    });
  } catch (err) {
    console.error('Speaking partner status error:', err);
    res.status(500).json({ error: 'Failed to load AI Speaking Partner status.' });
  }
});

// POST /api/speaking-partner/chat — Strict 3-Step Flow: Correction ("Aise Bolo") -> Suggestion ("Kaise Bataya Jaye") -> Reply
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
    const level = VALID_LEVELS.includes(req.body?.level) ? req.body.level : 'Intermediate';

    const settings = await getOrCreateSettings();
    const pg = await getPaymentSettingsMap();
    const gatewayLive = isRealPaymentGatewayLive(pg);
    const usageRow = await getOrCreateUsage(req.user.id);
    const usageState = computeUsageState(usageRow, settings);

    if (!usageState.has_active_access) {
      return res.status(402).json({
        code: usageState.subscription_expired ? 'SUBSCRIPTION_EXPIRED' : 'TRIAL_EXHAUSTED',
        error: gatewayLive
          ? `Your free trial turns are complete. Unlock the 6-month plan (₹${settings.unlock_price}) to continue.`
          : 'Your free trial turns are complete. Payment gateway is currently disabled — please contact Admin to enable access.',
        settings: toPublicSettings(settings, gatewayLive),
        usage: usageState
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
      level,
      history: recentHistory.reverse(),
      settings
    });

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
        (user_id, category, style_mode, level, user_text, has_error, corrected_text, correction_reason, suggestion_text, ai_reply)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        category,
        styleMode,
        level,
        userText,
        coach.has_error ? 1 : 0,
        coach.say_like_this,
        coach.correction_reason,
        coach.how_to_say_suggestion,
        coach.ai_reply
      ]
    );

    const updatedUsageRow = await getOrCreateUsage(req.user.id);
    const updatedUsage = computeUsageState(updatedUsageRow, settings);

    res.json({
      id: lastInsertRowid,
      category,
      style_mode: styleMode,
      level,
      user_text: userText,
      has_error: coach.has_error,
      say_like_this: coach.say_like_this,
      correction_reason: coach.correction_reason,
      how_to_say_suggestion: coach.how_to_say_suggestion,
      ai_reply: coach.ai_reply,
      ai_notice: coach.ai_notice || '',
      created_at: new Date().toISOString(),
      usage: updatedUsage,
      settings: toPublicSettings(settings, gatewayLive)
    });
  } catch (err) {
    console.error('Speaking partner chat error:', err);
    const status = err.statusCode || 500;
    res.status(status).json({ error: err.message || 'Could not generate AI reply. Please try again.' });
  }
});

// DELETE /api/speaking-partner/history — Clear chat view (NEVER resets free_messages_used)
router.delete('/history', requireAuth, async (req, res) => {
  try {
    await runSql('DELETE FROM speaking_partner_logs WHERE user_id = ?', [req.user.id]);
    res.json({ cleared: true });
  } catch (err) {
    console.error('Clear speaking history error:', err);
    res.status(500).json({ error: 'Failed to clear session history.' });
  }
});

// POST /api/speaking-partner/subscribe/create-order — STRICTLY DISABLED UNTIL REAL LIVE GATEWAY IS CONNECTED
router.post('/subscribe/create-order', requireAuth, async (req, res) => {
  try {
    const pg = await getPaymentSettingsMap();
    if (!isRealPaymentGatewayLive(pg)) {
      return res.status(503).json({
        code: 'PAYMENT_DISABLED',
        error: 'Payment gateway is currently disabled. Online subscription checkout will be enabled once a live payment gateway is connected.'
      });
    }

    const settings = await getOrCreateSettings();
    const total = Number(settings.unlock_price || 199);
    const adapter = getGatewayAdapter(pg.provider);
    const orderPayload = await adapter.createOrder({
      pg,
      total,
      receipt: `fp_sp6m_${req.user.id}_${Date.now()}`
    });

    res.json({
      ...orderPayload,
      planTitle: 'AI Speaking Partner — 6-Month Unlimited Plan',
      planMonths: 6
    });
  } catch (err) {
    console.error('Speaking partner create-order error:', err);
    res.status(err.statusCode || 400).json({ error: err.message || 'Failed to initialize payment.' });
  }
});

// POST /api/speaking-partner/subscribe/verify — STRICTLY VERIFIES REAL LIVE PAYMENT ONLY (NO FAKE/SANDBOX APPROVAL)
router.post('/subscribe/verify', requireAuth, async (req, res) => {
  try {
    const pg = await getPaymentSettingsMap();
    if (!isRealPaymentGatewayLive(pg)) {
      return res.status(503).json({
        code: 'PAYMENT_DISABLED',
        error: 'Payment gateway is currently disabled. No payment can be processed or simulated.'
      });
    }

    const {
      gatewayMode = '',
      gatewayOrderId = '',
      gatewayPaymentId = '',
      gatewaySignature = ''
    } = req.body || {};

    if (gatewayMode !== 'razorpay_live') {
      return res.status(400).json({
        code: 'PAYMENT_DISABLED',
        error: 'Only verified live gateway payments are accepted.'
      });
    }

    const settings = await getOrCreateSettings();
    const total = Number(settings.unlock_price || 199);
    const adapter = getGatewayAdapter(pg.provider);

    try {
      adapter.verifyPayment({ pg, gatewayMode, gatewayOrderId, gatewayPaymentId, gatewaySignature });
    } catch (verifyErr) {
      return res.status(400).json({ error: verifyErr.message });
    }

    const orderNumber = `FP-SP6M-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;
    const planItem = [
      {
        type: 'speaking_partner_6m',
        title: 'AI English Speaking Partner — 6-Month Plan',
        price_inr: total,
        qty: 1
      }
    ];

    const result = await withTransaction(async (tx) => {
      const { lastInsertRowid: orderId } = await tx.runSql(
        `INSERT INTO orders (user_id, order_number, items_json, subtotal_inr, discount_inr, coupon_code, total_inr, payment_method, payment_status)
         VALUES (?, ?, ?, ?, 0, '', ?, ?, 'paid')`,
        [req.user.id, orderNumber, JSON.stringify(planItem), total, total, `razorpay:${gatewayPaymentId}`]
      );

      await tx.runSql(
        `INSERT IGNORE INTO speaking_partner_usage
          (user_id, free_messages_used, paid_messages_remaining, is_unlocked, unlocked_at, subscription_expires_at, total_sessions, total_messages)
         VALUES (?, 0, 0, 0, NULL, NULL, 0, 0)`,
        [req.user.id]
      );

      await tx.runSql(
        `UPDATE speaking_partner_usage
         SET is_unlocked = 1,
             unlocked_at = NOW(),
             subscription_expires_at = DATE_ADD(GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()), INTERVAL 6 MONTH),
             total_sessions = total_sessions + 1,
             last_active_at = NOW()
         WHERE user_id = ?`,
        [req.user.id]
      );

      const updatedUsageRow = await tx.queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [req.user.id]);
      const orderRow = await tx.queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
      return { updatedUsageRow, orderRow };
    });

    const usage = computeUsageState(result.updatedUsageRow, settings);
    res.status(201).json({
      verified: true,
      order: result.orderRow,
      usage,
      message: `6-Month Plan Activated! Valid till ${usage.valid_till_label}.`
    });
  } catch (err) {
    console.error('Speaking partner verify payment error:', err);
    res.status(500).json({ error: 'Failed to verify payment and activate 6-month plan.' });
  }
});

// --- ADMIN ENDPOINTS ---

router.get('/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();

    const usageAgg = await queryOne(
      `SELECT
        COALESCE(SUM(total_sessions), 0) AS total_sessions,
        COALESCE(SUM(total_messages), 0) AS total_messages,
        COALESCE(SUM(CASE WHEN subscription_expires_at IS NOT NULL AND subscription_expires_at > NOW() THEN 1 ELSE 0 END), 0) AS active_subscribers
       FROM speaking_partner_usage`
    );
    const activeTodayRow = await queryOne(
      'SELECT COUNT(DISTINCT user_id) AS active_today FROM speaking_partner_logs WHERE DATE(created_at) = CURDATE()'
    );
    const revenueRow = await queryOne(
      "SELECT COALESCE(SUM(total_inr), 0) AS total_revenue, COUNT(*) AS paid_subscriptions FROM orders WHERE order_number LIKE 'FP-SP6M-%' AND payment_status = 'paid'"
    );

    res.json({
      settings,
      analytics: {
        total_sessions: Number(usageAgg?.total_sessions || 0),
        total_messages: Number(usageAgg?.total_messages || 0),
        active_subscribers: Number(usageAgg?.active_subscribers || 0),
        active_learners_today: Number(activeTodayRow?.active_today || 0),
        total_subscription_revenue: Number(revenueRow?.total_revenue || 0),
        paid_subscriptions: Number(revenueRow?.paid_subscriptions || 0)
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
    const rawPrice = body.unlock_price !== undefined ? body.unlock_price : body.session_price;
    const nextPrice = rawPrice !== undefined ? Math.max(1, Math.min(10000, Number(rawPrice))) : current.unlock_price;
    const nextProvider = body.ai_provider === 'openai' ? 'openai' : body.ai_provider === 'gemini' ? 'gemini' : current.ai_provider;
    const nextModel = body.ai_model !== undefined ? sanitizeText(body.ai_model, 120) || 'gemini-2.0-flash' : current.ai_model;
    const nextKey = body.ai_api_key !== undefined ? String(body.ai_api_key || '').trim() : current.ai_api_key;
    const nextTtsKey = body.tts_api_key !== undefined ? String(body.tts_api_key || '').trim() : current.tts_api_key;

    await runSql(
      `UPDATE speaking_partner_settings
       SET is_free_enabled = ?, free_trial_limit = ?, pricing_mode = 'six_month_plan',
           unlock_price = ?, session_price = ?, ai_provider = ?, ai_model = ?, ai_api_key = ?, tts_api_key = ?
       WHERE id = 1`,
      [nextFree, nextTrial, nextPrice, nextPrice, nextProvider, nextModel, nextKey, nextTtsKey]
    );

    const updated = await getOrCreateSettings();
    res.json({ settings: updated, message: 'AI Speaking Partner settings saved to MySQL!' });
  } catch (err) {
    console.error('Admin update speaking partner settings error:', err);
    res.status(500).json({ error: 'Failed to update AI Speaking Partner settings.' });
  }
});

export default router;
