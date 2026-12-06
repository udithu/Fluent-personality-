import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { api } from '../api';

const CATEGORIES = [
  'Daily Routine',
  'Job & Interview',
  'Public & Social',
  'Topic & Debate',
  'Vocabulary Practice'
];

const LEVELS = [
  {
    id: 'Beginner',
    title: 'Beginner',
    desc: 'Simple short English, gentle correction, slow & clear flow.'
  },
  {
    id: 'Intermediate',
    title: 'Intermediate',
    desc: 'Everyday natural English with grammar & phrasing polish.'
  },
  {
    id: 'Pro',
    title: 'Pro',
    desc: 'Fluent, expressive English with idiom & natural phrasing tips.'
  }
];

const VOICE_PROFILES = [
  { id: 'in_male', label: 'Male Partner (Indian)', lang: 'en-IN', gender: 'male', rate: 0.95, pitch: 0.93 },
  { id: 'in_female', label: 'Female Partner (Indian)', lang: 'en-IN', gender: 'female', rate: 0.95, pitch: 1.0 },
  { id: 'intl_male', label: 'Male Partner (US/UK)', lang: 'en-US', gender: 'male', rate: 0.96, pitch: 0.94 },
  { id: 'intl_female', label: 'Female Partner (US/UK)', lang: 'en-US', gender: 'female', rate: 0.96, pitch: 1.0 }
];

function selectBestVoice(voices = [], profileId = 'in_male') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const byName = (patterns) =>
    voices.find((v) => patterns.some((re) => re.test(`${v.name} ${v.lang}`)));

  if (profileId === 'in_male') {
    return (
      byName([/prabhat/i, /rishi/i, /ravi/i, /en[-_]in.*male/i, /india.*male/i]) ||
      byName([/google uk english male/i, /microsoft (guy|ryan|andrew|george|daniel)/i]) ||
      byName([/en[-_]in/i, /india/i]) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null
    );
  }
  if (profileId === 'in_female') {
    return (
      byName([/neerja/i, /heera/i, /en[-_]in.*female/i, /india.*female/i, /google.*india/i]) ||
      byName([/en[-_]in/i, /india/i]) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null
    );
  }
  if (profileId === 'intl_male') {
    return (
      byName([/microsoft (guy|ryan|andrew|christopher|george|daniel)/i, /google (us|uk) english male/i, /alex/i, /daniel/i, /male/i]) ||
      voices.find((v) => /^en[-_](us|gb)/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null
    );
  }
  return (
    byName([/microsoft (aria|jenny|sonia|libby|zira|samantha)/i, /google (us|uk) english female/i, /samantha/i, /victoria/i]) ||
    voices.find((v) => /^en[-_](us|gb)/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

export default function SpeakingPartnerPage({
  copy = {},
  user,
  onRequireAuth,
  onNavigate,
  onShowToast
}) {
  // Entry onboarding modal: user chooses Level + Category first
  const [setupComplete, setSetupComplete] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState('Intermediate');
  const [category, setCategory] = useState('Daily Routine');
  const [styleMode, setStyleMode] = useState('standard'); // standard | casual
  const [voiceProfileId, setVoiceProfileId] = useState('in_male'); // Default: Natural Indian Male Partner
  const [muted, setMuted] = useState(false);
  const [voicesList, setVoicesList] = useState([]);

  // Settings drawer
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Backend status & chat
  const [statusData, setStatusData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [inputText, setInputText] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [handsFreeActive, setHandsFreeActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [micError, setMicError] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');

  // 6-Month Subscription Popup (Existing Payment Gateway — NO Wallet)
  const [subPopupOpen, setSubPopupOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [pendingSandboxOrder, setPendingSandboxOrder] = useState(null);
  const [payError, setPayError] = useState('');

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const handsFreeRef = useRef(false);
  const capturedSpeechRef = useRef('');
  const sendingRef = useRef(false);
  const chatEndRef = useRef(null);

  const latestMetaRef = useRef({
    category,
    styleMode,
    level: selectedLevel,
    voiceProfileId,
    muted,
    user
  });
  useEffect(() => {
    latestMetaRef.current = {
      category,
      styleMode,
      level: selectedLevel,
      voiceProfileId,
      muted,
      user
    };
  }, [category, styleMode, selectedLevel, voiceProfileId, muted, user]);

  // Load TTS voices reliably (including async onvoiceschanged)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const syncVoices = () => {
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length > 0) setVoicesList(list);
    };
    syncVoices();
    window.speechSynthesis.onvoiceschanged = syncVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const stopHandsFreeMic = () => {
    handsFreeRef.current = false;
    setHandsFreeActive(false);
    setIsListening(false);
    clearSilenceTimer();
    try {
      recognitionRef.current?.stop();
    } catch {}
    try {
      window.speechSynthesis?.cancel();
      setIsAiSpeaking(false);
    } catch {}
  };

  const loadStatus = async () => {
    try {
      const data = await api.getSpeakingPartnerStatus();
      setStatusData(data);
      if (Array.isArray(data.history)) {
        setMessages(data.history);
      }
      if (data.usage && !data.usage.has_active_access && !data.settings?.is_free_enabled) {
        setSubPopupOpen(true);
      } else {
        setSubPopupOpen(false);
      }
    } catch (err) {
      setChatError(err.message || 'Failed to load AI Speaking Partner.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    loadStatus();
    return () => stopHandsFreeMic();
  }, [user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  const speakText = (text, onFinished = null) => {
    if (!text || latestMetaRef.current.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onFinished) onFinished();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const profile = VOICE_PROFILES.find((p) => p.id === latestMetaRef.current.voiceProfileId) || VOICE_PROFILES[0];
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = profile.lang;
      utter.rate = latestMetaRef.current.level === 'Beginner' ? 0.88 : profile.rate;
      utter.pitch = profile.pitch;

      const available = window.speechSynthesis.getVoices() || voicesList || [];
      const chosen = selectBestVoice(available, profile.id);
      if (chosen) utter.voice = chosen;

      utter.onstart = () => setIsAiSpeaking(true);
      utter.onend = () => {
        setIsAiSpeaking(false);
        if (onFinished) onFinished();
      };
      utter.onerror = () => {
        setIsAiSpeaking(false);
        if (onFinished) onFinished();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      setIsAiSpeaking(false);
      if (onFinished) onFinished();
    }
  };

  const startRecognitionCycle = () => {
    if (!handsFreeRef.current || sendingRef.current) return;
    setMicError('');

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      handsFreeRef.current = false;
      setHandsFreeActive(false);
      setMicError('Voice recognition is not supported in this browser. Please use Chrome/Edge or type below.');
      return;
    }

    try {
      try {
        recognitionRef.current?.stop();
      } catch {}

      const recognition = new SpeechRecognition();
      const profile = VOICE_PROFILES.find((p) => p.id === latestMetaRef.current.voiceProfileId) || VOICE_PROFILES[0];
      recognition.lang = profile.lang || 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;

      capturedSpeechRef.current = '';
      let finalSoFar = '';

      recognition.onstart = () => {
        setIsListening(true);
        setLiveTranscript('');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const chunk = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalSoFar += (finalSoFar ? ' ' : '') + chunk;
          } else {
            interim += chunk;
          }
        }
        const combined = (finalSoFar + (interim ? ' ' + interim : '')).trim();
        capturedSpeechRef.current = combined;
        setLiveTranscript(combined);
        setInputText(combined);

        clearSilenceTimer();
        if (combined.length >= 2) {
          silenceTimerRef.current = setTimeout(() => {
            const toSend = capturedSpeechRef.current.trim();
            if (toSend.length >= 2 && handsFreeRef.current && !sendingRef.current) {
              try {
                recognition.stop();
              } catch {}
              handleSend(toSend);
            }
          }, 1500);
        }
      };

      recognition.onerror = (event) => {
        clearSilenceTimer();
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          handsFreeRef.current = false;
          setHandsFreeActive(false);
          setMicError('Microphone permission was denied. Allow mic access in browser settings or type below.');
        } else if (event.error === 'no-speech') {
          if (handsFreeRef.current && !sendingRef.current) {
            setTimeout(() => startRecognitionCycle(), 400);
          }
        } else if (event.error !== 'aborted') {
          setMicError(`Microphone note: ${event.error}. You can also type below.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const leftover = capturedSpeechRef.current.trim();
        if (handsFreeRef.current && !sendingRef.current && !silenceTimerRef.current) {
          if (leftover.length >= 2) {
            handleSend(leftover);
          } else {
            setTimeout(() => {
              if (handsFreeRef.current && !sendingRef.current) startRecognitionCycle();
            }, 400);
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      handsFreeRef.current = false;
      setHandsFreeActive(false);
      setIsListening(false);
      setMicError('Unable to start microphone. Please check browser permissions or type below.');
    }
  };

  const handleToggleHandsFree = () => {
    if (handsFreeActive) {
      stopHandsFreeMic();
      return;
    }
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    handsFreeRef.current = true;
    setHandsFreeActive(true);
    startRecognitionCycle();
  };

  const handleSend = async (textOverride = null) => {
    const clean = String(textOverride !== null ? textOverride : inputText).trim();
    if (!clean || sendingRef.current) return;

    const { user: curUser, category: curCat, styleMode: curStyle, level: curLevel } = latestMetaRef.current;
    if (!curUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }

    clearSilenceTimer();
    capturedSpeechRef.current = '';
    sendingRef.current = true;
    setSending(true);
    setChatError('');

    try {
      const res = await api.sendSpeakingPartnerMessage({
        message: clean,
        category: curCat,
        style_mode: curStyle,
        level: curLevel
      });
      setMessages((prev) => [
        ...prev,
        {
          id: res.id,
          category: res.category,
          style_mode: res.style_mode,
          level: res.level || curLevel,
          user_text: res.user_text,
          has_error: Boolean(res.has_error),
          say_like_this: res.say_like_this,
          correction_reason: res.correction_reason,
          ai_reply: res.ai_reply,
          created_at: res.created_at
        }
      ]);
      setStatusData((prev) => ({
        ...(prev || {}),
        usage: res.usage,
        settings: res.settings
      }));
      setInputText('');
      setLiveTranscript('');

      const lockedNow = Boolean(res.usage && !res.usage.has_active_access && !res.settings?.is_free_enabled);
      if (lockedNow) {
        stopHandsFreeMic();
        setSubPopupOpen(true);
      }

      const restartLoopIfActive = () => {
        if (handsFreeRef.current && !lockedNow) {
          setTimeout(() => {
            if (handsFreeRef.current && !sendingRef.current) startRecognitionCycle();
          }, 350);
        }
      };

      const spoken = res.has_error
        ? `Say it like this: ${res.say_like_this}. ${res.ai_reply}`
        : res.ai_reply;
      speakText(spoken, restartLoopIfActive);
    } catch (err) {
      if (err.message?.toLowerCase().includes('free trial') || err.message?.toLowerCase().includes('expired') || err.message?.toLowerCase().includes('6 months')) {
        stopHandsFreeMic();
        setSubPopupOpen(true);
      }
      setChatError(err.message || 'Could not send message.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  // Direct Payment Gateway Checkout for 6-Month Subscription (NO Wallet)
  const finalizeSubscription = async (verifyPayload) => {
    const res = await api.verifySpeakingPartnerPayment(verifyPayload);
    setPendingSandboxOrder(null);
    setSubPopupOpen(false);
    setStatusData((prev) => ({ ...(prev || {}), usage: res.usage }));
    if (onShowToast) onShowToast(res.message || '6-Month Plan Activated!');
  };

  const handlePaySixMonths = async () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    setPayError('');
    setPaying(true);
    try {
      const gwOrder = await api.createSpeakingPartnerOrder();

      if (gwOrder.gatewayMode === 'free') {
        await finalizeSubscription({ gatewayMode: 'free' });
        return;
      }

      if (gwOrder.gatewayMode === 'razorpay_live') {
        if (!window.Razorpay) {
          await new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            script.onload = resolve;
            script.onerror = resolve;
            document.body.appendChild(script);
          });
        }
        if (!window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout. Please check your internet connection.');
        }

        const rzp = new window.Razorpay({
          key: gwOrder.keyId,
          amount: gwOrder.amountPaise,
          currency: gwOrder.currency || 'INR',
          name: 'Fluent Personality',
          description: 'AI English Speaking Partner — 6-Month Plan',
          order_id: gwOrder.gatewayOrderId || gwOrder.orderId,
          prefill: { name: user.name, email: user.email, contact: user.phone || '' },
          theme: { color: '#0B2545' },
          handler: async (response) => {
            try {
              await finalizeSubscription({
                gatewayMode: 'razorpay_live',
                gatewayOrderId: response.razorpay_order_id,
                gatewayPaymentId: response.razorpay_payment_id,
                gatewaySignature: response.razorpay_signature
              });
            } catch (vErr) {
              setPayError(vErr.message || 'Payment verification failed.');
            }
          }
        });
        rzp.open();
        return;
      }

      // Sandbox / Custom Redirect Gateway confirmation step
      setPendingSandboxOrder(gwOrder);
    } catch (err) {
      setPayError(err.message || 'Could not start payment.');
    } finally {
      setPaying(false);
    }
  };

  const handleClearSession = async () => {
    if (!window.confirm('Start a fresh conversation? (Your free trial / subscription status stays unchanged.)')) return;
    try {
      if (user) await api.clearSpeakingPartnerHistory();
      setMessages([]);
      setSettingsOpen(false);
      if (onShowToast) onShowToast('Started a fresh speaking session!');
    } catch (err) {
      if (onShowToast) onShowToast(err.message || 'Could not clear session.');
    }
  };

  const handleExportNotes = () => {
    const today = new Date().toLocaleString('en-IN');
    const lines = [
      '====================================================',
      'FLUENT PERSONALITY — AI SPEAKING PARTNER PRACTICE NOTES',
      '====================================================',
      `Date: ${today}`,
      `Level: ${selectedLevel}`,
      `Category: ${category}`,
      `Style Mode: ${styleMode === 'casual' ? 'Casual / Accent Style' : 'Normal English'}`,
      `Total Turns: ${messages.length}`,
      '====================================================',
      ''
    ];
    if (messages.length === 0) {
      lines.push('No conversation messages yet.');
    } else {
      messages.forEach((m, idx) => {
        lines.push(`--- Turn #${idx + 1} (${m.level || selectedLevel} | ${m.category || category}) ---`);
        lines.push(`You Said: ${m.user_text}`);
        if (m.has_error) {
          lines.push(`Say It Like This: ${m.say_like_this}`);
          if (m.correction_reason) lines.push(`Tip: ${m.correction_reason}`);
        } else {
          lines.push('Correction: Natural and accurate!');
        }
        lines.push(`AI Coach Reply: ${m.ai_reply}`);
        lines.push('');
      });
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluent-personality-speaking-notes-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (onShowToast) onShowToast('Practice notes exported (.txt)!');
  };

  const settings = statusData?.settings || { is_free_enabled: false, free_trial_limit: 5, unlock_price: 199 };
  const planPrice = Number(settings.unlock_price || 199);
  const usage = statusData?.usage;

  const getSubscriptionSummary = () => {
    if (settings.is_free_enabled) return 'Unlimited Free Mode (Enabled by Admin)';
    if (!user) return `Free Trial: ${settings.free_trial_limit} turns included`;
    if (usage?.subscription_active && usage?.valid_till_label) {
      return `Active Plan: Valid till ${usage.valid_till_label}`;
    }
    if (usage?.subscription_expired && usage?.valid_till_label) {
      return `Plan Expired on ${usage.valid_till_label} — Renew 6 Months`;
    }
    if (usage?.access_type === 'free_trial') {
      return `Free Trial: ${usage.free_messages_remaining} turn${usage.free_messages_remaining === 1 ? '' : 's'} left`;
    }
    return `Free Trial Used — Unlock 6 Months (₹${planPrice})`;
  };

  return (
    <section className="section" id="ai-speaking-partner" style={{ paddingTop: 20, paddingBottom: 32 }}>
      <div className="container" style={{ maxWidth: 960 }}>
        {/* ENTRY ONBOARDING MODAL: Level + Category First */}
        {!setupComplete ? (
          <div className="card" style={{ padding: 'clamp(20px, 4vw, 32px)', border: '2px solid #F59E0B' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src="/favicon.png"
                  alt="Fluent Personality"
                  style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'contain' }}
                />
                <span className="badge badge-amber">AI English Speaking Partner</span>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('/')}>
                <ArrowLeft size={14} /> Home
              </button>
            </div>

            <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.4rem, 3vw, 1.9rem)', color: 'var(--navy)' }}>
              Choose Your Level & Practice Topic
            </h1>
            <p style={{ margin: '0 0 22px', fontSize: '0.92rem', color: 'var(--slate)' }}>
              Pick your speaking level and category so your AI partner adapts its tone, difficulty, and questions immediately.
            </p>

            {/* 1. Level Selection */}
            <div style={{ marginBottom: 22 }}>
              <div className="label" style={{ marginBottom: 8 }}>1. Your Level</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 12 }}>
                {LEVELS.map((lvl) => {
                  const active = selectedLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setSelectedLevel(lvl.id)}
                      style={{
                        textAlign: 'left',
                        padding: 16,
                        borderRadius: 14,
                        border: active ? '2px solid #F59E0B' : '1.5px solid var(--border)',
                        background: active ? 'rgba(245, 158, 11, 0.12)' : 'var(--cream)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5
                      }}
                    >
                      <strong style={{ fontSize: '1.05rem', color: 'var(--navy)' }}>{lvl.title}</strong>
                      <span style={{ fontSize: '0.82rem', color: 'var(--slate)', lineHeight: 1.45 }}>{lvl.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Category Selection */}
            <div style={{ marginBottom: 24 }}>
              <div className="label" style={{ marginBottom: 8 }}>2. Practice Category</div>
              <div className="filter-pills" style={{ margin: 0 }}>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${category === cat ? 'active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>
                {getSubscriptionSummary()}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSetupComplete(true)}
              >
                <Mic size={16} /> Start Practicing ({selectedLevel} • {category})
              </button>
            </div>
          </div>
        ) : (
          /* CLEAN, DISTRACTION-FREE MAIN SCREEN */
          <div
            className="card"
            style={{
              padding: 0,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              minHeight: '72vh',
              border: '1.5px solid var(--border)'
            }}
          >
            {/* CLEAN TOP BAR: Style Mode + Voice Output + Mute/Unmute + Settings (⚙️) */}
            <div
              style={{
                padding: '12px 16px',
                background: '#0B2545',
                color: '#FFFFFF',
                borderBottom: '2px solid #F59E0B',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10
              }}
            >
              {/* Left: Brand mini + Style Mode Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <img
                  src="/favicon.png"
                  alt="FP"
                  style={{ width: 28, height: 28, borderRadius: 6, background: '#FFFFFF', padding: 2 }}
                />
                <div
                  role="group"
                  aria-label="English Style Mode"
                  style={{
                    display: 'inline-flex',
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: 999,
                    padding: 3,
                    gap: 2
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setStyleMode('standard')}
                    style={{
                      border: 'none',
                      borderRadius: 999,
                      padding: '5px 12px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: styleMode === 'standard' ? '#F59E0B' : 'transparent',
                      color: styleMode === 'standard' ? '#0B2545' : '#E2E8F0'
                    }}
                  >
                    Normal English
                  </button>
                  <button
                    type="button"
                    onClick={() => setStyleMode('casual')}
                    style={{
                      border: 'none',
                      borderRadius: 999,
                      padding: '5px 12px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: styleMode === 'casual' ? '#F59E0B' : 'transparent',
                      color: styleMode === 'casual' ? '#0B2545' : '#E2E8F0'
                    }}
                  >
                    Casual / Accent
                  </button>
                </div>
              </div>

              {/* Right: Voice Selector + Mute/Unmute + Settings Gear */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <select
                  value={voiceProfileId}
                  onChange={(e) => setVoiceProfileId(e.target.value)}
                  aria-label="AI Voice Output"
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255,255,255,0.25)',
                    borderRadius: 8,
                    padding: '6px 10px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {VOICE_PROFILES.map((vp) => (
                    <option key={vp.id} value={vp.id} style={{ color: '#0B2545' }}>
                      {vp.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (!muted) window.speechSynthesis?.cancel();
                    setMuted((m) => !m);
                  }}
                  aria-label={muted ? 'Unmute AI Voice' : 'Mute AI Voice'}
                  title={muted ? 'Unmute Voice' : 'Mute Voice'}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: muted ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.12)',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer'
                  }}
                >
                  {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open Settings"
                  title="Settings (Level, Category, Plan Validity, Export)"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    border: '1px solid rgba(245,158,11,0.55)',
                    background: 'rgba(245,158,11,0.18)',
                    color: '#FDE68A',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <Settings size={17} />
                </button>
              </div>
            </div>

            {/* Subtle Active Context Sub-Bar */}
            <div
              style={{
                padding: '7px 16px',
                background: 'var(--white)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: '0.78rem',
                color: 'var(--slate)'
              }}
            >
              <span>
                <strong style={{ color: 'var(--navy)' }}>{selectedLevel}</strong> • {category}
              </span>
              <span style={{ fontWeight: 700, color: usage?.subscription_active || settings.is_free_enabled ? 'var(--emerald)' : 'var(--navy)' }}>
                {getSubscriptionSummary()}
              </span>
            </div>

            {/* CHAT AREA: Correction-First Bubbles */}
            <div
              style={{
                padding: 18,
                flex: 1,
                maxHeight: 500,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                background: 'var(--cream)'
              }}
            >
              {loadingStatus ? (
                <div style={{ textAlign: 'center', color: 'var(--slate)', padding: 36 }}>
                  Loading your AI Speaking Partner...
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--slate)' }}>
                  <Mic size={34} color="#F59E0B" style={{ marginBottom: 10 }} />
                  <h3 style={{ margin: '0 0 6px', color: 'var(--navy)' }}>
                    Ready! Speak or Type in English
                  </h3>
                  <p style={{ margin: '0 auto 14px', maxWidth: 460, fontSize: '0.9rem', lineHeight: 1.6 }}>
                    Tap <strong>Hands-Free Mic</strong> to speak naturally (auto-sends after 1.5s pause &amp; auto-resumes after AI replies) or type below.
                  </p>
                  {!user && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={onRequireAuth}>
                      Sign In to Start Free Trial
                    </button>
                  )}
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div
                        style={{
                          maxWidth: '82%',
                          padding: '11px 15px',
                          borderRadius: '16px 16px 4px 16px',
                          background: '#0B2545',
                          color: '#FFFFFF',
                          fontSize: '0.94rem',
                          lineHeight: 1.5
                        }}
                      >
                        {m.user_text}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                      <div
                        style={{
                          maxWidth: '88%',
                          borderRadius: '16px 16px 16px 4px',
                          background: 'var(--white)',
                          border: '1px solid var(--border)',
                          overflow: 'hidden',
                          boxShadow: 'var(--shadow-sm)'
                        }}
                      >
                        {m.has_error && (
                          <div
                            style={{
                              padding: '11px 15px',
                              background: 'rgba(245, 158, 11, 0.14)',
                              borderBottom: '1px solid rgba(245, 158, 11, 0.4)'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#B45309' }}>
                                Say it like this
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '2px 6px', fontSize: '0.72rem' }}
                                onClick={() => speakText(m.say_like_this)}
                              >
                                <Volume2 size={13} /> Listen
                              </button>
                            </div>
                            <div style={{ fontWeight: 800, fontSize: '0.97rem', color: 'var(--navy)', marginBottom: 3 }}>
                              “{m.say_like_this}”
                            </div>
                            {m.correction_reason && (
                              <div style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>
                                💡 {m.correction_reason}
                              </div>
                            )}
                          </div>
                        )}

                        <div style={{ padding: '11px 15px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--emerald)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              {!m.has_error && <CheckCircle2 size={13} />} AI Speaking Partner
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 6px', fontSize: '0.72rem' }}
                              onClick={() => speakText(m.ai_reply)}
                            >
                              <Volume2 size={13} /> Speak
                            </button>
                          </div>
                          <div style={{ fontSize: '0.94rem', color: 'var(--navy)', lineHeight: 1.6 }}>
                            {m.ai_reply}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {sending && (
                <div style={{ fontSize: '0.85rem', color: 'var(--slate)', fontStyle: 'italic' }}>
                  AI Speaking Partner is replying...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Live Hands-Free Status + Errors */}
            {(handsFreeActive || liveTranscript || isListening || isAiSpeaking || micError || chatError) && (
              <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--white)', display: 'grid', gap: 5 }}>
                {handsFreeActive && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: isAiSpeaking ? 'var(--navy)' : '#059669' }}>
                      {isAiSpeaking
                        ? '🔊 AI Speaking... Mic will auto-resume'
                        : isListening
                        ? '🎙️ Hands-Free ON — Pause 1.5s to auto-send'
                        : '⏳ Hands-Free Active...'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={stopHandsFreeMic}
                      style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', padding: '4px 10px' }}
                    >
                      <MicOff size={13} /> Stop Mic
                    </button>
                  </div>
                )}
                {(isListening || liveTranscript) && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--navy)' }}>
                    <strong style={{ color: '#D97706' }}>You said: </strong>
                    <span>{liveTranscript || 'Listening...'}</span>
                  </div>
                )}
                {micError && (
                  <div style={{ fontSize: '0.8rem', color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <AlertCircle size={14} /> {micError}
                  </div>
                )}
                {chatError && (
                  <div style={{ fontSize: '0.8rem', color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <AlertCircle size={14} /> {chatError}
                  </div>
                )}
              </div>
            )}

            {/* BOTTOM COMPOSER: Hands-Free Mic + Text Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              style={{
                padding: '12px 14px',
                borderTop: '1px solid var(--border)',
                background: 'var(--white)',
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                flexWrap: 'wrap'
              }}
            >
              <button
                type="button"
                onClick={handleToggleHandsFree}
                aria-label={handsFreeActive ? 'Stop Mic' : 'Start Hands-Free Mic'}
                style={{
                  height: 44,
                  padding: '0 14px',
                  borderRadius: 999,
                  border: handsFreeActive ? '2px solid #EF4444' : '1px solid var(--border)',
                  background: handsFreeActive ? '#DC2626' : '#0B2545',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                {handsFreeActive ? <MicOff size={16} /> : <Mic size={16} color="#F59E0B" />}
                <span>{handsFreeActive ? 'Stop Mic' : 'Hands-Free Mic'}</span>
              </button>

              <input
                type="text"
                className="input"
                style={{ flex: '1 1 190px' }}
                placeholder={user ? 'Speak hands-free or type here...' : 'Sign in to start practicing...'}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={sending}
              />

              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={sending || !inputText.trim()}
                style={{ height: 42, padding: '0 16px' }}
              >
                <Send size={15} /> {sending ? '...' : 'Send'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* SETTINGS (⚙️) DRAWER / MODAL */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI Speaking Partner Settings"
          onClick={() => setSettingsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2100,
            background: 'rgba(7, 17, 32, 0.72)',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 380,
              height: '100%',
              background: 'var(--white)',
              padding: 22,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              boxShadow: '-8px 0 32px rgba(0,0,0,0.35)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Settings size={18} color="#F59E0B" /> Practice Settings
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSettingsOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {/* Subscription Status & Expiry Date */}
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--cream)',
                border: '1px solid var(--border)',
                display: 'grid',
                gap: 6
              }}
            >
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--slate)', textTransform: 'uppercase' }}>
                Subscription Status
              </div>
              <div style={{ fontWeight: 800, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={15} color="#F59E0B" /> {getSubscriptionSummary()}
              </div>
              {!settings.is_free_enabled && !usage?.subscription_active && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={() => {
                    setSettingsOpen(false);
                    setSubPopupOpen(true);
                  }}
                >
                  <CreditCard size={14} /> Unlock 6 Months (₹{planPrice})
                </button>
              )}
            </div>

            {/* Change Level */}
            <div>
              <div className="label" style={{ marginBottom: 8 }}>Change Level</div>
              <div className="filter-pills" style={{ margin: 0 }}>
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`filter-pill ${selectedLevel === lvl.id ? 'active' : ''}`}
                    onClick={() => setSelectedLevel(lvl.id)}
                  >
                    {lvl.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Change Category */}
            <div>
              <div className="label" style={{ marginBottom: 8 }}>Change Category</div>
              <div className="filter-pills" style={{ margin: 0 }}>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${category === cat ? 'active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions: Export + Clear/New Session + Back Home */}
            <div style={{ display: 'grid', gap: 10, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportNotes}>
                <Download size={15} /> Export Practice Notes (.txt)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleClearSession}>
                <RotateCcw size={15} /> Clear / New Session
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('/')}>
                <ArrowLeft size={15} /> Back to Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6-MONTH SUBSCRIPTION POPUP (EXISTING PAYMENT GATEWAY — NO WALLET) */}
      {subPopupOpen && !settings.is_free_enabled && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="6-Month AI Speaking Partner Plan"
          onClick={() => setSubPopupOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2200,
            background: 'rgba(7, 17, 32, 0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 460, border: '2px solid #F59E0B' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Lock size={12} /> 6-Month Unlimited Plan
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubPopupOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <h3 style={{ margin: '0 0 6px', fontSize: '1.35rem', color: 'var(--navy)' }}>
              {usage?.subscription_expired
                ? 'Renew Your 6-Month AI Speaking Partner'
                : 'Unlock 6 Months of Unlimited Speaking'}
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--slate)', lineHeight: 1.55 }}>
              {usage?.subscription_expired
                ? `Your previous 6-month plan expired on ${usage.valid_till_label}. Renew now for 6 more months of unlimited hands-free practice.`
                : 'Your free trial turns are complete. Unlock unlimited hands-free English practice, instant corrections, and natural Indian Male & Female voices for 6 full months!'}
            </p>

            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
                color: '#FFFFFF',
                marginBottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>6-Month AI Speaking Partner Plan</div>
                <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#FDE68A' }}>₹{planPrice}</div>
              </div>
              <span className="badge badge-emerald">Valid 180 Days</span>
            </div>

            {payError && (
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(239,68,68,0.12)', color: '#B91C1C', fontSize: '0.84rem', marginBottom: 12 }}>
                {payError}
              </div>
            )}

            {pendingSandboxOrder ? (
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={16} color="var(--emerald)" /> Payment Gateway Ready ({pendingSandboxOrder.provider || 'Sandbox'})
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>
                  Order ID: <strong>{pendingSandboxOrder.gatewayOrderId || pendingSandboxOrder.orderId}</strong> • Amount: <strong>₹{planPrice}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={async () => {
                    setPaying(true);
                    try {
                      await finalizeSubscription({
                        gatewayMode: pendingSandboxOrder.gatewayMode || 'sandbox',
                        gatewayOrderId: pendingSandboxOrder.gatewayOrderId || pendingSandboxOrder.orderId,
                        gatewayPaymentId: `pay_${Date.now()}`,
                        gatewaySignature: 'sandbox_verified'
                      });
                    } catch (err) {
                      setPayError(err.message || 'Verification failed.');
                    } finally {
                      setPaying(false);
                    }
                  }}
                  disabled={paying}
                >
                  {paying ? 'Activating 6-Month Plan...' : `Confirm ₹${planPrice} Payment & Unlock 6 Months`}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                disabled={paying}
                onClick={handlePaySixMonths}
              >
                <CreditCard size={16} /> {paying ? 'Connecting Payment Gateway...' : `Pay ₹${planPrice} & Unlock 6 Months`}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
