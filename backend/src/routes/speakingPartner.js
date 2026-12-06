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

function formatPlanDurationLabel(days) {
  const d = Math.max(1, Math.round(Number(days || 180)));
  if (d === 365 || d === 360) return '12 Months';
  if (d % 30 === 0) {
    const months = d / 30;
    return `${months} Month${months === 1 ? '' : 's'}`;
  }
  return `${d} Day${d === 1 ? '' : 's'}`;
}

async function getOrCreateSettings() {
  let row = await queryOne('SELECT * FROM speaking_partner_settings WHERE id = 1');
  if (!row) {
    await runSql(
      `INSERT IGNORE INTO speaking_partner_settings
        (id, is_free_enabled, free_trial_limit, free_trial_minutes, plan_duration_days, pricing_mode, session_price, unlock_price, ai_provider, ai_model, ai_api_key, tts_api_key)
       VALUES (1, 0, 5, 5, 180, 'subscription_plan', 199.00, 199.00, 'groq', 'openai/gpt-oss-120b', '', '')`
    );
    row = await queryOne('SELECT * FROM speaking_partner_settings WHERE id = 1');
  }
  const planPrice = Number(row?.unlock_price ?? row?.session_price ?? 199);
  const planDurationDays = Math.max(1, Math.min(3650, Math.round(Number(row?.plan_duration_days ?? 180))));
  const freeTrialMinutes = Math.max(0, Math.min(1440, Math.round(Number(row?.free_trial_minutes ?? 5))));
  const rawProvider = String(row?.ai_provider || '').toLowerCase();
  const aiProvider = rawProvider === 'groq' ? 'groq' : rawProvider === 'openai' ? 'openai' : 'gemini';
  return {
    id: 1,
    is_free_enabled: Boolean(row?.is_free_enabled),
    free_trial_limit: Math.max(0, Number(row?.free_trial_limit ?? 5)),
    free_trial_minutes: freeTrialMinutes,
    unlock_price: planPrice,
    plan_duration_days: planDurationDays,
    plan_months: Math.max(1, Math.round(planDurationDays / 30)),
    plan_duration_label: formatPlanDurationLabel(planDurationDays),
    ai_provider: aiProvider,
    ai_model: row?.ai_model || 'openai/gpt-oss-120b',
    ai_api_key: row?.ai_api_key || '',
    tts_api_key: row?.tts_api_key || '',
    updated_at: row?.updated_at || null
  };
}

function toPublicSettings(s, paymentGatewayLive = false) {
  return {
    is_free_enabled: s.is_free_enabled,
    free_trial_limit: s.free_trial_limit,
    free_trial_minutes: s.free_trial_minutes,
    unlock_price: s.unlock_price,
    plan_duration_days: s.plan_duration_days,
    plan_months: s.plan_months,
    plan_duration_label: s.plan_duration_label,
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
        (user_id, free_messages_used, paid_messages_remaining, is_unlocked, unlocked_at, subscription_expires_at, trial_started_at, total_sessions, total_messages)
       VALUES (?, 0, 0, 0, NULL, NULL, NULL, 0, 0)`,
      [userId]
    );
    row = await queryOne('SELECT * FROM speaking_partner_usage WHERE user_id = ?', [userId]);
  }
  return row;
}

function computeUsageState(usageRow, settings) {
  const freeUsed = Math.max(0, Number(usageRow?.free_messages_used || 0));
  const trialMinutes = Math.max(0, Number(settings.free_trial_minutes ?? 5));
  const trialTotalSeconds = trialMinutes * 60;

  const trialStartedDate = usageRow?.trial_started_at ? new Date(usageRow.trial_started_at) : null;
  const hasValidTrialStart = Boolean(trialStartedDate && !Number.isNaN(trialStartedDate.getTime()));
  const trialExpiresMs = hasValidTrialStart ? trialStartedDate.getTime() + trialTotalSeconds * 1000 : null;
  const trialSecondsRemaining =
    trialMinutes <= 0
      ? 0
      : hasValidTrialStart
      ? Math.max(0, Math.floor((trialExpiresMs - Date.now()) / 1000))
      : trialTotalSeconds;
  const isTrialExpired = trialMinutes <= 0 || (hasValidTrialStart && trialSecondsRemaining <= 0);

  const subExpiry = usageRow?.subscription_expires_at ? new Date(usageRow.subscription_expires_at) : null;
  const hasValidSubDate = Boolean(subExpiry && !Number.isNaN(subExpiry.getTime()));
  const isSubscriptionActive = Boolean(hasValidSubDate && subExpiry.getTime() > Date.now());
  const isSubscriptionExpired = Boolean(hasValidSubDate && subExpiry.getTime() <= Date.now());

  let accessType = 'locked';
  if (settings.is_free_enabled) accessType = 'global_free';
  else if (isSubscriptionActive) accessType = 'subscription_active';
  else if (trialSecondsRemaining > 0) accessType = 'free_trial';

  return {
    free_messages_used: freeUsed,
    free_trial_minutes: trialMinutes,
    trial_started_at: hasValidTrialStart ? trialStartedDate.toISOString() : null,
    trial_expires_at: trialExpiresMs ? new Date(trialExpiresMs).toISOString() : null,
    trial_seconds_remaining: trialSecondsRemaining,
    trial_expired: isTrialExpired,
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

// Smart, context-aware, non-repeating 3-step English coach fallback (when no Gemini/OpenAI API key is set yet)
function buildLocalCoachResponse(userText, category, styleMode, level = 'Intermediate', history = []) {
  const original = userText.trim();
  const lower = original.toLowerCase();
  let corrected = original;
  const reasons = [];
  let customSuggestion = '';

  const previousReplies = new Set(
    (Array.isArray(history) ? history : []).map((h) => String(h.ai_reply || '').trim().toLowerCase())
  );
  const turnIndex = Array.isArray(history) ? history.length : 0;

  // 1. Detect Hinglish / Hindi words so we guide the learner into natural English
  const hinglishMap = [
    [/^\s*(han|haan)\s+(chalega|thik hai|theek hai|ok)\s*$/i, 'Yes, that works for me!', 'Try saying "Yes, that works for me!" or "Sounds good!" instead of Hinglish.'],
    [/^\s*(han|haan|ji)\s*(han|haan)?\s*$/i, 'Yes, I agree!', 'Instead of "han", say "Yes, sure!" or "Yes, that makes sense."'],
    [/^\s*(nahi|nai|na)\s*(bhai|yaar)?\s*$/i, 'No, I do not think so.', 'Use a clear English phrase like "No, not really" or "Actually, I prefer something else."'],
    [/^\s*(thik|theek)\s*(hai)?\s*$/i, 'That sounds good to me.', 'Say "That sounds good" or "All good!" instead of "theek hai".'],
    [/^\s*(kya|kya hua|kya bolu)\b/i, 'What should I say next?', 'Ask clearly in English: "What should I talk about next?"']
  ];

  let matchedHinglishPhrase = false;
  for (const [rx, eng, why] of hinglishMap) {
    if (rx.test(original)) {
      corrected = eng;
      reasons.push(why);
      customSuggestion = `When agreeing or reacting quickly, keep 2-3 ready English phrases like "Sounds good!", "That works for me!", or "Got it!" so you don't slip back into Hindi.`;
      matchedHinglishPhrase = true;
      break;
    }
  }

  const hinglishWordRegex = /\b(hai|hain|nahi|kya|kaise|mera|meri|mere|tum|aap|yaar|bhai|chalega|theek|thik|pareshan|jivan|insan|bol|raha|rahi|kar|karna|vah|wah|are|arey|haan|han|mein|ko|se|par|abhi|kal|aaj)\b/i;
  const hasHinglish = !matchedHinglishPhrase && hinglishWordRegex.test(original);

  if (hasHinglish) {
    if (/\bproject\b/i.test(original)) {
      corrected = 'Wow, that is a really impressive project!';
      reasons.push('Express your reaction in full English instead of mixing Hindi words like "are vah".');
      customSuggestion = 'Start with a natural English reaction ("Wow, that looks great!") and then add one detail about what you like about the project.';
    } else if (/\bpareshan|problem|tension|stress\b/i.test(original)) {
      corrected = 'Sometimes life gets stressful when too many things happen at once.';
      reasons.push('Translate your thought into simple English using "stressful" or "overwhelming" instead of Hindi words.');
      customSuggestion = 'Break big thoughts into two short English sentences: first say how you feel ("I feel stressed today"), then say why ("because I have a lot of work").';
    } else {
      corrected = `Try expressing that in English, e.g., "${
        category === 'Job & Interview'
          ? 'I am working hard to improve my communication skills for my career.'
          : category === 'Public & Social'
          ? 'I want to speak confidently whenever I meet new people.'
          : 'I am practicing my English speaking every day to become more fluent.'
      }"`;
      reasons.push('It looks like you spoke in Hindi/Hinglish—try saying the same idea in simple English words!');
      customSuggestion = 'Even if your English sentence is short or imperfect, speak in English only—I will polish it for you step by step.';
    }
  }

  // 2. Grammar & Natural English rules (when speaking in English)
  if (!matchedHinglishPhrase && !hasHinglish) {
    const rules = [
      [/\brepeat\s+again\b/gi, 'repeat', '"Repeat" already means "say again"—so say "repeat" instead of "repeat again".'],
      [/\bwhy\s+repeat\b/gi, 'why it is repeating', 'Include the subject and verb: "why it is repeating" instead of "why repeat".'],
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
      [/\bcan\s+able\s+to\b/i, 'can', 'Use either "can" or "am able to", not both together.'],
      [/\b(\w+)\s+\1\b/gi, '$1', 'Avoid repeating the same word twice in a row.']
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
  }

  const normalizedOrig = original.replace(/[.!?]+$/, '').trim().toLowerCase();
  const normalizedCorr = corrected.replace(/[.!?]+$/, '').trim().toLowerCase();
  const hasError = matchedHinglishPhrase || hasHinglish || normalizedOrig !== normalizedCorr;

  // 3. Dynamic, varied suggestions ("Kaise Bataya Jaye")
  const suggestionPool = {
    Beginner: [
      'Use a simple 3-part formula: Subject + Verb + Detail (e.g., "I drink tea every morning.").',
      'Keep sentences short and pause calmly between ideas instead of rushing.',
      'Add a time word like "every day", "yesterday", or "in the morning" to make your sentence complete.',
      'Start with "I like...", "I usually...", or "I want to..." whenever you feel stuck.'
    ],
    Intermediate: [
      'Extend your answer by adding "because..." or "for example..." so your conversation flows naturally.',
      'Connect two short thoughts with "and", "but", or "so" instead of stopping after one phrase.',
      'Use specific verbs (like "manage", "prepare", "enjoy") instead of generic ones ("do", "make") to sound clearer.',
      'Share a quick personal reason or feeling at the end of your sentence to sound more engaging.'
    ],
    Pro: [
      'Frame your answer with a clear headline first, then back it up with one concrete example or outcome.',
      'Weave in natural transitions like "To be honest,", "On the flip side,", or "What really stands out is..."',
      'Vary your sentence rhythm—pair a crisp punchy statement with a slightly longer reflective follow-up.',
      'Highlight contrast or impact using expressive phrasing to sound polished and executive.'
    ]
  };
  const pool = suggestionPool[level] || suggestionPool.Intermediate;
  const howToSay = customSuggestion || pool[turnIndex % pool.length];

  // 4. Context-aware, NON-REPEATING conversational replies
  const normCat = category === 'Topic / Debate' ? 'Topic & Debate' : category;
  let candidateReplies = [];

  if (/\b(hi|hello|hey|good morning|good evening|good afternoon)\b/i.test(lower)) {
    candidateReplies = [
      `Hey there! Great to talk with you today. How has your day been going so far?`,
      `Hello! Welcome to our ${normCat} practice. What is something interesting that happened to you recently?`
    ];
  } else if (/\bhow are you\b/i.test(lower)) {
    candidateReplies = [
      `I'm doing great, thanks for asking! How are you feeling today, and what would you like to talk about?`,
      `I'm fantastic and ready to help you practice! Tell me—what's been keeping you busy this week?`
    ];
  } else if (/\brepeat|repeating|again and again\b/i.test(lower)) {
    candidateReplies = [
      `Good catch—sorry about that! Let's switch gears right now. Tell me about something you genuinely enjoy doing in your free time.`,
      `My bad! Let's talk about something fresh. What is one goal you are excited to achieve this year?`
    ];
  } else if (/\bproject|work|office|job|boss|company|interview\b/i.test(lower)) {
    candidateReplies = [
      `That sounds like meaningful work! What is the most challenging part of your project or job right now?`,
      `Nice! When you explain your work to someone new, how do you describe what you do in two simple sentences?`,
      `Interesting! What new skill are you hoping to master for your career next?`
    ];
  } else if (/\bmorning|wake|sleep|breakfast|gym|walk|tea|coffee|routine\b/i.test(lower)) {
    candidateReplies = [
      `Sounds like a nice part of your day! What time do you usually finish your main tasks in the evening?`,
      `Love that! Do you prefer quiet mornings or energetic evenings for getting things done?`,
      `Nice routine! If you could change one thing about your daily schedule, what would it be?`
    ];
  } else if (/\bpareshan|stress|tired|hard|difficult|nervous|problem\b/i.test(lower)) {
    candidateReplies = [
      `I totally understand—we all have days like that. What usually helps you relax and reset your mind?`,
      `Thanks for sharing that honestly! When things feel overwhelming, what is the first small step you take?`
    ];
  } else if (hasHinglish || matchedHinglishPhrase) {
    candidateReplies = [
      `Got it! Now try saying that same thought again in English—take your time, even one short sentence is awesome!`,
      `Nice try! Let's practice in English together: tell me in one simple English sentence what you did earlier today.`,
      `You're doing great! Try repeating the "Aise Bolo" sentence out loud, and then tell me what you plan to do next.`
    ];
  } else {
    const categoryPools = {
      'Daily Routine': [
        `That's really relatable! What do you usually look forward to most during your day?`,
        `Nice! How do you spend your weekends compared to weekdays?`,
        `Sounds good! What is one small habit that always puts you in a good mood?`,
        `Interesting! Do you prefer planning your day ahead or going with the flow?`
      ],
      'Job & Interview': [
        `Great answer! How would you describe your biggest strength to a hiring manager?`,
        `Well said! Can you tell me about a time you solved a tough problem at work or college?`,
        `Nice clarity! Where do you see your career heading over the next two years?`,
        `Good point! What motivates you most when working on a team project?`
      ],
      'Public & Social': [
        `That's a great perspective! What makes a conversation feel comfortable and enjoyable for you?`,
        `Nice! If you met a stranger at a coffee shop or event, how would you start talking to them?`,
        `Well expressed! Do you enjoy speaking in front of groups, or do you prefer one-on-one chats?`,
        `Love that! Who is someone whose speaking style you really admire, and why?`
      ],
      'Topic & Debate': [
        `Interesting point! What is one strong argument someone from the opposite side might give?`,
        `Thoughtful view! Can you share a real-life example that proves your point?`,
        `Good reasoning! Do you think technology makes communication easier or more distracting today?`,
        `Strong stance! Has your opinion on this topic ever changed over time?`
      ],
      'Vocabulary Practice': [
        `Nice effort! Try using the word "confident" or "consistent" in your next sentence.`,
        `Well done! Can you describe your favorite movie or book using two strong adjectives?`,
        `Great! Try rephrasing what you just said using a slightly different verb.`,
        `Awesome! Make a quick sentence using the phrase "look forward to".`
      ]
    };
    candidateReplies = categoryPools[normCat] || categoryPools['Daily Routine'];
  }

  // Pick a reply that has NOT been used recently
  let chosenReply = candidateReplies.find((r) => !previousReplies.has(r.trim().toLowerCase()));
  if (!chosenReply) {
    const fallbackPool = [
      `Tell me more about that—what happened next?`,
      `That's interesting! Why is that important to you right now?`,
      `Nice! How would you explain that to a close friend in simple English?`,
      `Great! Let's keep going—what's another detail you can add to that story?`
    ];
    chosenReply =
      fallbackPool.find((r) => !previousReplies.has(r.trim().toLowerCase())) ||
      candidateReplies[turnIndex % candidateReplies.length];
  }

  return {
    has_error: hasError,
    say_like_this: hasError ? corrected : original,
    correction_reason: hasError
      ? reasons[0] || 'This phrasing sounds clearer and more natural in English.'
      : 'Your sentence is already clear and accurate!',
    how_to_say_suggestion: howToSay,
    ai_reply: chosenReply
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
      ...buildLocalCoachResponse(userText, category, styleMode, level, history),
      ai_notice: 'Built-in Coach active. Add a free Gemini or OpenAI API key in Admin → AI Speaking Partner for full live LLM conversations.'
    };
  }

  // Auto-detect provider from key prefix so Admin can't hit a mismatch error
  const effectiveProvider = /^gsk_/i.test(apiKey)
    ? 'groq'
    : /^sk-/i.test(apiKey)
    ? 'openai'
    : /^AIza|^AQ\./i.test(apiKey)
    ? 'gemini'
    : settings.ai_provider;

  const levelInstruction =
    level === 'Beginner'
      ? 'Learner Level: Beginner. Use very simple, short English sentences, gentle corrections, and slow, clear questions.'
      : level === 'Pro'
      ? 'Learner Level: Pro. Use fluent, expressive, articulate English and give idiom, nuance, and natural phrasing feedback.'
      : 'Learner Level: Intermediate. Use everyday natural English with clear grammar and phrasing improvements.';

  const styleInstruction =
    styleMode === 'casual'
      ? 'Style Mode: Casual / Accent Style. Actively rewrite stiff textbook phrases in "say_like_this" into natural native spoken contractions like "gonna" (for going to), "wanna" (for want to), "gotta" (for got to), "kinda", and explain briefly how native speakers shorten phrases.'
      : 'Style Mode: Normal English. Teach clean, grammatically complete, formal/neutral English without slang or informal reductions.';

  const systemPrompt = [
    'You are a friendly, natural English Speaking Partner on Fluent Personality.',
    `Learner Level: ${level}. Active Topic: ${category}.`,
    levelInstruction,
    styleInstruction,
    'STRICT RULES:',
    '- Stay 100% on what the user actually said or asked. NEVER give random or off-topic replies.',
    '- If the user spoke in Hindi/Hinglish or broken English, first understand what they meant, show the exact natural English sentence in "say_like_this", and then directly answer their actual message in "ai_reply".',
    '- Keep responses short, clear, and conversational (2-3 sentences max) so they sound great when spoken aloud.',
    'Always respond with STRICT valid JSON (no markdown fences) with EXACTLY these 5 keys:',
    '1. "has_error" (boolean): true if the user sentence had a grammar mistake, Hinglish words, or unnatural phrasing; false if already correct.',
    '2. "say_like_this" (string): Exact right/natural English sentence for what the user tried to say.',
    '3. "correction_reason" (string): Short 1-line friendly explanation of why.',
    '4. "how_to_say_suggestion" (string): Brief 1-line speaking tip relevant to their sentence (empty string if not needed).',
    '5. "ai_reply" (string): Direct, natural conversational answer to what the user actually said or asked + 1 short follow-up question on the SAME topic. NEVER repeat the correction or say "Your corrected sentence is..." here — talk like a real friend responding to their meaning.'
  ].join('\n');

  const recentTurns = (history || []).slice(-6).map((h) => `User: ${h.user_text}\nCoach: ${h.ai_reply}`).join('\n');
  const userPrompt = recentTurns
    ? `Recent conversation:\n${recentTurns}\n\nLatest User Message: "${userText}"`
    : `User Message: "${userText}"`;

  let rawJsonText = '';
  try {
    if (effectiveProvider === 'openai' || effectiveProvider === 'groq') {
      const isGroq = effectiveProvider === 'groq';
      const endpoint = isGroq
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';
      const rawModel = String(settings.ai_model || '').trim();
      const model = isGroq
        ? (/^(openai\/gpt-oss-|qwen\/|allam-)/i.test(rawModel) ? rawModel : 'openai/gpt-oss-120b')
        : (/^gpt|^o1|^o3/i.test(rawModel) ? rawModel : 'gpt-4o-mini');
      const payload = {
        model,
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      };
      if (isGroq && /gpt-oss/i.test(model)) {
        payload.reasoning_effort = 'low';
        payload.max_completion_tokens = 1000;
      }
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000)
      });
      if (resp.status === 402 || resp.status === 429) {
        return {
          ...buildLocalCoachResponse(userText, category, styleMode, level, history),
          ai_notice: `AI API credits/quota exhausted (HTTP ${resp.status}). Using built-in coach — add credits or a new API key in Admin → AI Speaking Partner.`
        };
      }
      if (resp.status === 401 || resp.status === 403) {
        const err = new Error('AI API key is invalid or unauthorized. Please update the API key in Admin → AI Speaking Partner.');
        err.statusCode = 502;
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
      const rawModel = String(settings.ai_model || '').trim();
      const model =
        !rawModel || /^gemini-(1\.5|2\.0|2\.5)-flash$/i.test(rawModel)
          ? 'gemini-3.8-flash'
          : rawModel;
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
      if (resp.status === 402 || resp.status === 429) {
        return {
          ...buildLocalCoachResponse(userText, category, styleMode, level, history),
          ai_notice: `Gemini API credits/quota depleted (HTTP ${resp.status}). Using built-in coach — top up credits at ai.studio/projects or paste a new Gemini/Groq/OpenAI key in Admin.`
        };
      }
      if (resp.status === 400 || resp.status === 401 || resp.status === 403) {
        const err = new Error('Gemini API key is invalid or restricted. Please check your API key in Admin → AI Speaking Partner.');
        err.statusCode = 502;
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
  } catch (err) {
    if (err.statusCode) throw err;
    return {
      ...buildLocalCoachResponse(userText, category, styleMode, level, history),
      ai_notice: 'AI service temporarily unreachable — using built-in coach for this turn.'
    };
  }

  const cleaned = rawJsonText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (typeof parsed.ai_reply !== 'string' || !parsed.ai_reply.trim()) {
    const err = new Error('AI returned an unexpected response format. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  const sayLikeThis = String(parsed.say_like_this || userText).trim();
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const hasError = Boolean(parsed.has_error) || (Boolean(sayLikeThis) && norm(sayLikeThis) !== norm(userText));

  return {
    has_error: hasError,
    say_like_this: sayLikeThis,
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

// POST /api/speaking-partner/start-trial — Starts the one-time N-minute free trial clock ONCE per user (never resets)
router.post('/start-trial', requireAuth, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const pg = await getPaymentSettingsMap();
    const gatewayLive = isRealPaymentGatewayLive(pg);
    let usageRow = await getOrCreateUsage(req.user.id);
    const currentUsage = computeUsageState(usageRow, settings);

    if (
      !settings.is_free_enabled &&
      !currentUsage.subscription_active &&
      settings.free_trial_minutes > 0 &&
      !usageRow.trial_started_at
    ) {
      await runSql(
        'UPDATE speaking_partner_usage SET trial_started_at = NOW(), last_active_at = NOW() WHERE user_id = ? AND trial_started_at IS NULL',
        [req.user.id]
      );
      usageRow = await getOrCreateUsage(req.user.id);
    }

    res.json({
      settings: toPublicSettings(settings, gatewayLive),
      usage: computeUsageState(usageRow, settings)
    });
  } catch (err) {
    console.error('Speaking partner start-trial error:', err);
    res.status(500).json({ error: 'Failed to start free trial timer.' });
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
    let usageRow = await getOrCreateUsage(req.user.id);
    let usageState = computeUsageState(usageRow, settings);

    if (!usageState.has_active_access) {
      return res.status(402).json({
        code: usageState.subscription_expired ? 'SUBSCRIPTION_EXPIRED' : 'TRIAL_EXPIRED',
        error: gatewayLive
          ? `Your ${settings.free_trial_minutes}-minute free trial is over. Subscribe to the ${settings.plan_duration_label} plan (₹${settings.unlock_price}) to continue.`
          : `Your ${settings.free_trial_minutes}-minute free trial is over. Payment gateway is currently disabled — please contact Admin or check back soon.`,
        settings: toPublicSettings(settings, gatewayLive),
        usage: usageState
      });
    }

    // Start the one-time trial clock on first interaction if not already started
    if (usageState.access_type === 'free_trial' && !usageRow.trial_started_at) {
      await runSql(
        'UPDATE speaking_partner_usage SET trial_started_at = NOW(), last_active_at = NOW() WHERE user_id = ? AND trial_started_at IS NULL',
        [req.user.id]
      );
      usageRow = await getOrCreateUsage(req.user.id);
      usageState = computeUsageState(usageRow, settings);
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

// POST /api/speaking-partner/tts — Human-like Neural Voice via Groq Orpheus V1 (uses existing Groq key, falls back gracefully)
router.post('/tts', requireAuth, async (req, res) => {
  try {
    let rawText = sanitizeText(req.body?.text, 520);
    if (rawText.length > 440) {
      const cut = rawText.slice(0, 440);
      const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
      rawText = lastStop > 180 ? cut.slice(0, lastStop + 1).trim() : cut.replace(/\s+\S*$/, '').trim();
    }
    if (!rawText) {
      return res.status(400).json({ error: 'Text is required.' });
    }
    const settings = await getOrCreateSettings();
    const ttsKey = String(settings.tts_api_key || '').trim();
    const groqKey = /^gsk_/i.test(ttsKey) ? ttsKey : /^gsk_/i.test(settings.ai_api_key || '') ? settings.ai_api_key.trim() : '';

    if (!groqKey) {
      return res.status(503).json({ code: 'TTS_UNAVAILABLE', error: 'Neural TTS key not configured.' });
    }

    const allowedVoices = ['troy', 'hannah', 'daniel', 'autumn', 'diana', 'austin'];
    const voice = allowedVoices.includes(String(req.body?.voice || '').toLowerCase())
      ? String(req.body.voice).toLowerCase()
      : 'troy';

    const resp = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`
      },
      body: JSON.stringify({
        model: 'canopylabs/orpheus-v1-english',
        voice,
        input: rawText,
        response_format: 'wav'
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!resp.ok) {
      return res.status(503).json({ code: 'TTS_FALLBACK', error: 'Neural TTS unavailable, falling back to browser voice.' });
    }

    const audioBuffer = Buffer.from(await resp.arrayBuffer());
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    res.send(audioBuffer);
  } catch (err) {
    console.error('Speaking partner TTS error:', err.message);
    res.status(503).json({ code: 'TTS_FALLBACK', error: 'Neural TTS unavailable.' });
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
      receipt: `fp_sp_${req.user.id}_${Date.now()}`
    });

    res.json({
      ...orderPayload,
      planTitle: `AI Speaking Partner — ${settings.plan_duration_label} Unlimited Plan`,
      planMonths: settings.plan_months,
      planDurationDays: settings.plan_duration_days,
      planDurationLabel: settings.plan_duration_label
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
    const planDays = Math.max(1, Number(settings.plan_duration_days || 180));
    const planItem = [
      {
        type: 'speaking_partner_plan',
        title: `AI English Speaking Partner — ${settings.plan_duration_label} Plan`,
        price_inr: total,
        duration_days: planDays,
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
          (user_id, free_messages_used, paid_messages_remaining, is_unlocked, unlocked_at, subscription_expires_at, trial_started_at, total_sessions, total_messages)
         VALUES (?, 0, 0, 0, NULL, NULL, NULL, 0, 0)`,
        [req.user.id]
      );

      await tx.runSql(
        `UPDATE speaking_partner_usage
         SET is_unlocked = 1,
             unlocked_at = NOW(),
             subscription_expires_at = DATE_ADD(GREATEST(COALESCE(subscription_expires_at, NOW()), NOW()), INTERVAL ? DAY),
             total_sessions = total_sessions + 1,
             last_active_at = NOW()
         WHERE user_id = ?`,
        [planDays, req.user.id]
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
      message: `${settings.plan_duration_label} Plan Activated! Valid till ${usage.valid_till_label}.`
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
    const nextTrialMinutes =
      body.free_trial_minutes !== undefined
        ? Math.max(0, Math.min(1440, Math.round(Number(body.free_trial_minutes))))
        : current.free_trial_minutes;
    const rawDurationDays =
      body.plan_duration_days !== undefined
        ? Number(body.plan_duration_days)
        : body.plan_months !== undefined
        ? Number(body.plan_months) * 30
        : current.plan_duration_days;
    const nextDurationDays = Math.max(1, Math.min(3650, Math.round(rawDurationDays || 180)));
    const rawPrice = body.unlock_price !== undefined ? body.unlock_price : body.session_price;
    const nextPrice = rawPrice !== undefined ? Math.max(1, Math.min(100000, Number(rawPrice))) : current.unlock_price;
    const nextProvider =
      body.ai_provider === 'groq'
        ? 'groq'
        : body.ai_provider === 'openai'
        ? 'openai'
        : body.ai_provider === 'gemini'
        ? 'gemini'
        : current.ai_provider;
    const nextModel = body.ai_model !== undefined ? sanitizeText(body.ai_model, 120) || 'openai/gpt-oss-120b' : current.ai_model;
    const nextKey = body.ai_api_key !== undefined ? String(body.ai_api_key || '').trim() : current.ai_api_key;
    const nextTtsKey = body.tts_api_key !== undefined ? String(body.tts_api_key || '').trim() : current.tts_api_key;

    await runSql(
      `UPDATE speaking_partner_settings
       SET is_free_enabled = ?, free_trial_limit = ?, free_trial_minutes = ?, plan_duration_days = ?, pricing_mode = 'subscription_plan',
           unlock_price = ?, session_price = ?, ai_provider = ?, ai_model = ?, ai_api_key = ?, tts_api_key = ?
       WHERE id = 1`,
      [nextFree, nextTrial, nextTrialMinutes, nextDurationDays, nextPrice, nextPrice, nextProvider, nextModel, nextKey, nextTtsKey]
    );

    const updated = await getOrCreateSettings();
    res.json({ settings: updated, message: 'AI Speaking Partner settings saved to MySQL!' });
  } catch (err) {
    console.error('Admin update speaking partner settings error:', err);
    res.status(500).json({ error: 'Failed to update AI Speaking Partner settings.' });
  }
});

export default router;
