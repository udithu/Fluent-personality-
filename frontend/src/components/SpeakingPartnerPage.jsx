import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Lock,
  Mic,
  MicOff,
  PlusCircle,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Wallet
} from 'lucide-react';
import { api } from '../api';

const CATEGORIES = [
  'Daily Routine',
  'Job & Interview',
  'Public & Social',
  'Topic / Debate',
  'Vocabulary Practice'
];

const LEVELS = [
  {
    id: 'Beginner',
    title: 'Beginner',
    desc: 'Simple short English, gentle correction, slow & clear speaking flow.'
  },
  {
    id: 'Intermediate',
    title: 'Intermediate',
    desc: 'Everyday natural English with clear grammar & phrasing improvements.'
  },
  {
    id: 'Pro',
    title: 'Pro',
    desc: 'Fluent, expressive English with idiom & executive phrasing feedback.'
  }
];

const VOICE_OPTIONS = [
  { code: 'en-IN', label: 'Indian English (en-IN) — Default' },
  { code: 'en-US', label: 'US English (en-US)' },
  { code: 'en-GB', label: 'UK English (en-GB)' }
];

export default function SpeakingPartnerPage({
  copy = {},
  user,
  onRequireAuth,
  onNavigate,
  onShowToast
}) {
  const [selectedLevel, setSelectedLevel] = useState(null); // null -> prompt on entry
  const [category, setCategory] = useState('Daily Routine');
  const [styleMode, setStyleMode] = useState('standard'); // standard | casual
  const [voiceLang, setVoiceLang] = useState('en-IN'); // Default Indian English (en-IN)
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voicesList, setVoicesList] = useState([]);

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
  const [paywallPrompt, setPaywallPrompt] = useState(false);

  // Wallet Recharge Modal
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [rechargeAmount, setRechargeAmount] = useState(199);
  const [recharging, setRecharging] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const handsFreeRef = useRef(false);
  const capturedSpeechRef = useRef('');
  const sendingRef = useRef(false);
  const chatEndRef = useRef(null);

  // Refs for latest settings inside speech callbacks
  const latestMetaRef = useRef({ category, styleMode, level: selectedLevel || 'Intermediate', voiceLang, autoSpeak, user });
  useEffect(() => {
    latestMetaRef.current = {
      category,
      styleMode,
      level: selectedLevel || 'Intermediate',
      voiceLang,
      autoSpeak,
      user
    };
  }, [category, styleMode, selectedLevel, voiceLang, autoSpeak, user]);

  // Load speechSynthesis voices (ensuring en-IN is detected when loaded asynchronously)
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
      if (data.settings?.unlock_price) {
        setRechargeAmount(Number(data.settings.unlock_price));
      }
      if (data.usage && !data.usage.has_active_access) {
        setPaywallPrompt(true);
      } else {
        setPaywallPrompt(false);
      }
    } catch (err) {
      setChatError(err.message || 'Failed to load AI Speaking Partner.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    loadStatus();
    return () => {
      stopHandsFreeMic();
    };
  }, [user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  const speakText = (text, langOverride = null, onFinished = null) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onFinished) onFinished();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const { voiceLang: curLang, level: curLevel, styleMode: curStyle } = latestMetaRef.current;
      const targetLang = langOverride || curLang || 'en-IN';
      utter.lang = targetLang;
      utter.rate = curLevel === 'Beginner' ? 0.88 : curStyle === 'casual' || curLevel === 'Pro' ? 1.02 : 0.96;

      const available = window.speechSynthesis.getVoices() || voicesList || [];
      const exact = available.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
      const indianFallback =
        targetLang === 'en-IN'
          ? available.find((v) => /en[-_]in/i.test(v.lang) || /india/i.test(v.name))
          : null;
      const englishFallback = available.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (exact) utter.voice = exact;
      else if (indianFallback) utter.voice = indianFallback;
      else if (englishFallback) utter.voice = englishFallback;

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
      recognition.lang = latestMetaRef.current.voiceLang || 'en-IN';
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

        // Auto-Send after ~1.5 seconds of silence
        clearSilenceTimer();
        if (combined.length >= 2) {
          silenceTimerRef.current = setTimeout(() => {
            const toSend = capturedSpeechRef.current.trim();
            if (toSend.length >= 2 && handsFreeRef.current && !sendingRef.current) {
              try {
                recognition.stop();
              } catch {}
              handleSend(toSend, true);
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
          // In hands-free mode, quietly restart listening if still active
          if (handsFreeRef.current && !sendingRef.current) {
            setTimeout(() => startRecognitionCycle(), 400);
          }
        } else if (event.error !== 'aborted') {
          setMicError(`Microphone note: ${event.error}. You can also type below.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        // If user stopped speaking naturally and we have text not yet sent, send it; otherwise keep loop alive
        const leftover = capturedSpeechRef.current.trim();
        if (handsFreeRef.current && !sendingRef.current && !silenceTimerRef.current) {
          if (leftover.length >= 2) {
            handleSend(leftover, true);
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

  const handleSend = async (textOverride = null, fromHandsFree = false) => {
    const clean = String(textOverride !== null ? textOverride : inputText).trim();
    if (!clean || sendingRef.current) return;

    const { user: curUser, category: curCat, styleMode: curStyle, level: curLevel, autoSpeak: curAutoSpeak } =
      latestMetaRef.current;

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
        settings: res.settings,
        wallet_balance: res.wallet_balance
      }));
      setInputText('');
      setLiveTranscript('');

      const lockedNow = Boolean(res.usage && !res.usage.has_active_access);
      setPaywallPrompt(lockedNow);
      if (lockedNow) {
        stopHandsFreeMic();
      }

      const restartLoopIfActive = () => {
        if (handsFreeRef.current && !lockedNow) {
          setTimeout(() => {
            if (handsFreeRef.current && !sendingRef.current) startRecognitionCycle();
          }, 350);
        }
      };

      if (curAutoSpeak || fromHandsFree) {
        const spoken = res.has_error
          ? `Say it like this: ${res.say_like_this}. ${res.ai_reply}`
          : res.ai_reply;
        speakText(spoken, null, restartLoopIfActive);
      } else {
        restartLoopIfActive();
      }
    } catch (err) {
      if (err.message?.toLowerCase().includes('free trial') || err.message?.toLowerCase().includes('unlock')) {
        setPaywallPrompt(true);
        stopHandsFreeMic();
      }
      setChatError(err.message || 'Could not send message.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleUnlockWithWallet = async () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    setUnlocking(true);
    setChatError('');
    try {
      const res = await api.unlockSpeakingPartner();
      setStatusData((prev) => ({
        ...(prev || {}),
        usage: res.usage,
        wallet_balance: res.wallet_balance
      }));
      setPaywallPrompt(false);
      if (onShowToast) onShowToast(res.message || 'Unlocked! Enjoy unlimited AI Speaking Partner access.');
    } catch (err) {
      if (err.message?.toLowerCase().includes('insufficient')) {
        setWalletModalOpen(true);
        loadWalletHistory();
      }
      setChatError(err.message || 'Unable to unlock.');
    } finally {
      setUnlocking(false);
    }
  };

  const loadWalletHistory = async () => {
    if (!user) return;
    try {
      const res = await api.getWallet();
      setWalletTransactions(res.transactions || []);
      setStatusData((prev) => ({ ...(prev || {}), wallet_balance: res.wallet_balance }));
    } catch {}
  };

  const handleOpenWalletModal = () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    setWalletModalOpen(true);
    loadWalletHistory();
  };

  const handleRechargeWallet = async (e) => {
    e.preventDefault();
    setRecharging(true);
    try {
      const res = await api.rechargeWallet(Number(rechargeAmount));
      setStatusData((prev) => ({ ...(prev || {}), wallet_balance: res.wallet_balance }));
      if (onShowToast) onShowToast(res.message || `₹${rechargeAmount} added to your Wallet!`);
      await loadWalletHistory();
    } catch (err) {
      if (onShowToast) onShowToast(err.message || 'Wallet recharge failed.');
    } finally {
      setRecharging(false);
    }
  };

  const handleExportNotes = () => {
    const today = new Date().toLocaleString('en-IN');
    const activeLvl = selectedLevel || 'Intermediate';
    const lines = [
      '====================================================',
      'FLUENT PERSONALITY — AI SPEAKING PARTNER PRACTICE NOTES',
      '====================================================',
      `Date: ${today}`,
      `Level: ${activeLvl}`,
      `Active Category: ${category}`,
      `Style Mode: ${styleMode === 'casual' ? 'Casual Spoken & Accent Style' : 'Standard / Normal English'}`,
      `Total Turns: ${messages.length}`,
      '====================================================',
      ''
    ];

    if (messages.length === 0) {
      lines.push('No conversation messages yet. Start practicing to export your notes!');
    } else {
      messages.forEach((m, idx) => {
        lines.push(`--- Turn #${idx + 1} (${m.level || activeLvl} | ${m.category || category} | ${m.style_mode === 'casual' ? 'Casual' : 'Standard'}) ---`);
        lines.push(`You Said: ${m.user_text}`);
        if (m.has_error) {
          lines.push(`Say It Like This: ${m.say_like_this}`);
          if (m.correction_reason) lines.push(`Grammar / Flow Tip: ${m.correction_reason}`);
        } else {
          lines.push('Correction: Great! Your phrasing was natural and accurate.');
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

  const settings = statusData?.settings || {
    is_free_enabled: false,
    free_trial_limit: 5,
    unlock_price: 199
  };
  const unlockPrice = Number(settings.unlock_price || settings.session_price || 199);
  const usage = statusData?.usage;
  const walletBalance = Number(statusData?.wallet_balance ?? user?.wallet_balance ?? 0);
  const needsBalance = walletBalance < unlockPrice;
  const activeLevel = selectedLevel || 'Intermediate';

  const renderStatusPill = () => {
    if (settings.is_free_enabled) {
      return (
        <span className="badge badge-emerald" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={13} /> Unlimited Free Mode ON
        </span>
      );
    }
    if (!user) {
      return (
        <span className="badge badge-amber">
          One-Time Free Trial: {settings.free_trial_limit} messages included
        </span>
      );
    }
    if (usage?.is_unlocked || usage?.access_type === 'unlocked') {
      return (
        <span className="badge badge-emerald" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <CheckCircle2 size={13} /> Full Unlimited Access Unlocked
        </span>
      );
    }
    if (usage?.access_type === 'free_trial') {
      return (
        <span className="badge badge-amber">
          Free Trial: {usage.free_messages_remaining} message{usage.free_messages_remaining === 1 ? '' : 's'} left
        </span>
      );
    }
    return (
      <span className="badge" style={{ background: 'rgba(239,68,68,0.14)', color: '#B91C1C' }}>
        <Lock size={12} /> Free Trial Used — Unlock for ₹{unlockPrice}
      </span>
    );
  };

  return (
    <section className="section" id="ai-speaking-partner">
      <div className="container" style={{ maxWidth: 1020 }}>
        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 14,
            marginBottom: 20
          }}
        >
          <div>
            <div className="section-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} color="#F59E0B" /> {copy.spEyebrow || 'AI Spoken English Coach'}
            </div>
            <h1 className="section-title" style={{ marginBottom: 6 }}>
              {copy.spTitle || 'AI English Speaking Partner'}
            </h1>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              {copy.spDesc ||
                'Speak hands-free with instant "Say It Like This" corrections, Indian English voice output, and level-based coaching.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('/')}>
              <ArrowLeft size={15} /> {copy.backToHomeLabel || 'Back to Home'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleExportNotes}>
              <Download size={15} /> Export Practice Notes (.txt)
            </button>
          </div>
        </div>

        {/* Immediate Level Selection Prompt on Entry */}
        {!selectedLevel && (
          <div
            className="card"
            role="region"
            aria-label="Choose Your Speaking Level"
            style={{
              marginBottom: 22,
              padding: '24px 22px',
              border: '2px solid #F59E0B',
              background: 'var(--white)'
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <span className="badge badge-amber" style={{ marginBottom: 8 }}>Step 1 — Choose Your Level</span>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.38rem', color: 'var(--navy)' }}>
                Select Your English Speaking Level to Begin
              </h2>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)' }}>
                Your AI Speaking Partner instantly adapts its vocabulary, pace, and correction style to your level.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 14 }}>
              {LEVELS.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedLevel(lvl.id)}
                  style={{
                    textAlign: 'left',
                    padding: 18,
                    borderRadius: 14,
                    border: '1.5px solid var(--border)',
                    background: 'var(--cream)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6
                  }}
                >
                  <strong style={{ fontSize: '1.08rem', color: 'var(--navy)' }}>{lvl.title}</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--slate)', lineHeight: 1.5 }}>{lvl.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Status + Wallet Strip */}
        <div
          className="card"
          style={{
            padding: '14px 18px',
            marginBottom: 18,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            borderLeft: '4px solid #F59E0B'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {renderStatusPill()}
            {!settings.is_free_enabled && !usage?.is_unlocked && (
              <span style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>
                One-time unlock: <strong>₹{unlockPrice}</strong> (no repeated recharges)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {user ? (
              <>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    color: 'var(--navy)'
                  }}
                >
                  <Wallet size={16} color="#F59E0B" /> Wallet: ₹{walletBalance.toFixed(2)}
                </span>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenWalletModal}>
                  <PlusCircle size={14} /> Recharge Wallet
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={onRequireAuth}>
                Sign In to Start Free Trial
              </button>
            )}
          </div>
        </div>

        {/* Controls Card: Level, Category, Style Mode, Voice TTS */}
        <div className="card" style={{ padding: 18, marginBottom: 18, display: 'grid', gap: 14 }}>
          {/* Level + Category Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>1. Speaking Level</div>
              <div className="filter-pills" style={{ margin: 0 }}>
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`filter-pill ${activeLevel === lvl.id ? 'active' : ''}`}
                    onClick={() => setSelectedLevel(lvl.id)}
                  >
                    {lvl.title}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="label" style={{ marginBottom: 6 }}>2. Practice Category</div>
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
          </div>

          {/* Style Mode + Voice Accent Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>3. Style Mode</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${styleMode === 'standard' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setStyleMode('standard')}
                  style={{ justifyContent: 'center' }}
                >
                  Standard English
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${styleMode === 'casual' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setStyleMode('casual')}
                  style={{ justifyContent: 'center' }}
                >
                  Casual & Accent
                </button>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--slate)', marginTop: 5 }}>
                {styleMode === 'casual'
                  ? 'Teaches natural spoken reductions like "gonna", "wanna", "gotta", "kinda", "lemme".'
                  : 'Teaches clean, grammatically complete, formal & neutral English.'}
              </div>
            </div>

            <div>
              <div className="label" style={{ marginBottom: 6 }}>4. AI Voice Output (Default: Indian English en-IN)</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  className="input"
                  style={{ flex: '1 1 180px', padding: '8px 10px', fontSize: '0.86rem' }}
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value)}
                  aria-label="Select AI voice accent"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`btn btn-sm ${autoSpeak ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => {
                    if (autoSpeak) window.speechSynthesis?.cancel();
                    setAutoSpeak((v) => !v);
                  }}
                >
                  {autoSpeak ? <Volume2 size={15} /> : <VolumeX size={15} />}
                  <span>{autoSpeak ? 'Auto-Speak ON' : 'Auto-Speak OFF'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Conversation Chat Area */}
        <div
          className="card"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 420
          }}
        >
          {/* Transcript Feed */}
          <div
            style={{
              padding: 20,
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
              <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--slate)' }}>
                <Mic size={34} color="#F59E0B" style={{ marginBottom: 10 }} />
                <h3 style={{ margin: '0 0 6px', color: 'var(--navy)' }}>
                  Ready to Practice {category} ({activeLevel})!
                </h3>
                <p style={{ margin: '0 auto', maxWidth: 500, fontSize: '0.9rem', lineHeight: 1.6 }}>
                  Turn <strong>Hands-Free Mic ON</strong> to speak naturally — your sentence auto-sends after a 1.5s pause, AI replies in Indian English voice, and listening restarts automatically!
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {/* User Bubble */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <div
                      style={{
                        maxWidth: '82%',
                        padding: '12px 16px',
                        borderRadius: '16px 16px 4px 16px',
                        background: '#0B2545',
                        color: '#FFFFFF',
                        fontSize: '0.94rem',
                        lineHeight: 1.55
                      }}
                    >
                      <div style={{ fontSize: '0.7rem', color: '#FDE68A', fontWeight: 700, marginBottom: 4 }}>
                        You said • {m.level || activeLevel} • {m.category} ({m.style_mode === 'casual' ? 'Casual' : 'Standard'})
                      </div>
                      <div>{m.user_text}</div>
                    </div>
                  </div>

                  {/* AI Correction-First Bubble */}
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
                            padding: '12px 16px',
                            background: 'rgba(245, 158, 11, 0.14)',
                            borderBottom: '1px solid rgba(245, 158, 11, 0.4)'
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 4
                            }}
                          >
                            <span
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                color: '#B45309'
                              }}
                            >
                              Say it like this
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 6px', fontSize: '0.74rem' }}
                              onClick={() => speakText(m.say_like_this)}
                              title="Listen to corrected phrase"
                            >
                              <Volume2 size={13} /> Listen
                            </button>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '0.98rem', color: 'var(--navy)', marginBottom: 4 }}>
                            “{m.say_like_this}”
                          </div>
                          {m.correction_reason && (
                            <div style={{ fontSize: '0.82rem', color: 'var(--slate)', lineHeight: 1.45 }}>
                              💡 {m.correction_reason}
                            </div>
                          )}
                        </div>
                      )}

                      <div style={{ padding: '12px 16px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 4
                          }}
                        >
                          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--emerald)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {!m.has_error && <CheckCircle2 size={13} />} AI Speaking Partner
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '2px 6px', fontSize: '0.74rem' }}
                            onClick={() => speakText(m.ai_reply)}
                            title="Listen to AI reply"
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
              <div style={{ fontSize: '0.86rem', color: 'var(--slate)', fontStyle: 'italic' }}>
                AI Speaking Partner is reviewing your sentence and replying...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* ₹199 One-Time Unlock Paywall Banner when Strict Free Trial Exhausted */}
          {user && paywallPrompt && !settings.is_free_enabled && !usage?.is_unlocked && (
            <div
              style={{
                padding: '16px 20px',
                background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
                color: '#FFFFFF',
                borderTop: '2px solid #F59E0B',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#FDE68A', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={16} /> One-Time Free Trial Complete — Unlock Full Access for ₹{unlockPrice}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#E2E8F0', marginTop: 3 }}>
                  Pay ₹{unlockPrice} once from your Website Wallet to unlock unlimited AI Speaking Partner access automatically (no repeated recharges). Wallet Balance: <strong>₹{walletBalance.toFixed(2)}</strong>
                </div>
              </div>

              {needsBalance ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenWalletModal}>
                  <Wallet size={15} /> Insufficient Wallet Balance — Recharge ₹{unlockPrice}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={unlocking}
                  onClick={handleUnlockWithWallet}
                >
                  <Wallet size={15} /> {unlocking ? 'Unlocking...' : `Unlock Full Access (₹${unlockPrice})`}
                </button>
              )}
            </div>
          )}

          {/* Live Hands-Free Status + "You said:" Speech Preview + Errors */}
          {(handsFreeActive || liveTranscript || isListening || isAiSpeaking || micError || chatError) && (
            <div style={{ padding: '10px 18px', borderTop: '1px solid var(--border)', background: 'var(--white)', display: 'grid', gap: 6 }}>
              {handsFreeActive && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: isAiSpeaking ? '#0B2545' : '#059669' }}>
                    {isAiSpeaking
                      ? '🔊 AI Speaking... Mic will auto-resume right after'
                      : isListening
                      ? '🎙️ Hands-Free Listening ON — Pause 1.5s to auto-send'
                      : '⏳ Hands-Free Loop Active...'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={stopHandsFreeMic}
                    style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', padding: '5px 12px' }}
                  >
                    <MicOff size={14} /> Stop Mic
                  </button>
                </div>
              )}
              {(isListening || liveTranscript) && (
                <div style={{ fontSize: '0.86rem', color: 'var(--navy)' }}>
                  <strong style={{ color: '#D97706' }}>{isListening ? 'You said (live): ' : 'You said: '}</strong>
                  <span>{liveTranscript || 'Speak clearly into your microphone...'}</span>
                </div>
              )}
              {micError && (
                <div style={{ fontSize: '0.82rem', color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} /> {micError}
                </div>
              )}
              {chatError && (
                <div style={{ fontSize: '0.82rem', color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} /> {chatError}
                </div>
              )}
            </div>
          )}

          {/* Dual Input Composer: Hands-Free Mic Button + Text Fallback */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{
              padding: '14px 16px',
              borderTop: '1px solid var(--border)',
              background: 'var(--white)',
              display: 'flex',
              gap: 10,
              alignItems: 'center',
              flexWrap: 'wrap'
            }}
          >
            <button
              type="button"
              onClick={handleToggleHandsFree}
              aria-label={handsFreeActive ? 'Stop Mic' : 'Start Hands-Free Mic'}
              title={handsFreeActive ? 'Stop Hands-Free Mic' : 'Start Hands-Free Mic (auto-send on pause)'}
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
              style={{ flex: '1 1 200px' }}
              placeholder={
                user
                  ? `Speak hands-free or type in English (${activeLevel})...`
                  : 'Sign in to start practicing with AI Speaking Partner...'
              }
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
              <Send size={15} /> {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>
      </div>

      {/* Website Wallet Recharge & History Modal */}
      {walletModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Website Wallet Recharge"
          onClick={() => setWalletModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            background: 'rgba(7, 17, 32, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={19} color="#F59E0B" /> Website Wallet
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWalletModalOpen(false)}>
                Close
              </button>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
                color: '#FFFFFF',
                marginBottom: 16
              }}
            >
              <div style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>Available Wallet Balance</div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#FDE68A' }}>₹{walletBalance.toFixed(2)}</div>
            </div>

            <form onSubmit={handleRechargeWallet} style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
              <div className="label">Quick Recharge Amount (INR ₹)</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[unlockPrice, 299, 499, 999].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`btn btn-sm ${Number(rechargeAmount) === amt ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setRechargeAmount(amt)}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  className="input"
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={recharging}>
                  {recharging ? 'Adding...' : `Add ₹${rechargeAmount}`}
                </button>
              </div>
            </form>

            <div>
              <div className="label" style={{ marginBottom: 8 }}>Recent Wallet Transactions</div>
              {walletTransactions.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>No wallet transactions yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {walletTransactions.slice(0, 8).map((tx) => (
                    <div
                      key={tx.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: 'var(--cream)',
                        fontSize: '0.82rem'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{tx.description}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--slate)' }}>
                          {new Date(tx.created_at).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <strong style={{ color: tx.type === 'credit' ? 'var(--emerald)' : '#DC2626' }}>
                        {tx.type === 'credit' ? '+' : '-'}₹{Number(tx.amount).toFixed(2)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
