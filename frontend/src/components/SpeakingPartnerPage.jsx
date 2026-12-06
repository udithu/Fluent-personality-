import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Flame,
  Lightbulb,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { api } from '../api';
import { getPracticeStreak, recordPracticeActivity } from '../utils/practiceStreak';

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

function scoreVoice(v) {
  const hay = `${v.name} ${v.lang}`.toLowerCase();
  if (/en[-_]in/.test(hay) || /india/.test(hay)) {
    if (/prabhat|rishi|ravi|male/.test(hay)) return 100;
    if (/neerja|heera|female/.test(hay)) return 95;
    return 90;
  }
  if (/en[-_](gb|us)/.test(hay)) {
    if (/natural|neural|online|google|guy|ryan|andrew|aria|jenny|sonia|daniel|samantha/.test(hay)) return 80;
    return 70;
  }
  if (/^en/i.test(v.lang)) return 50;
  return 0;
}

function formatVoiceLabel(v) {
  const hay = `${v.name} ${v.lang}`.toLowerCase();
  const region =
    /en[-_]in|india/.test(hay)
      ? 'Indian'
      : /en[-_]gb|uk|british/.test(hay)
      ? 'UK'
      : /en[-_]us|united states|us /.test(hay)
      ? 'US'
      : v.lang;
  const cleanName = v.name
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Google\s+/i, '')
    .replace(/\s+Online\s*\(Natural\)/i, '')
    .replace(/\s*-\s*English.*$/i, '')
    .trim();
  return `${cleanName} (${region})`;
}

function buildVoiceOptions(rawVoices = []) {
  const seen = new Set();
  const english = [];
  for (const v of rawVoices) {
    if (!v || !v.voiceURI || seen.has(v.voiceURI)) continue;
    if (!/^en/i.test(v.lang) && !/english|india/i.test(v.name)) continue;
    seen.add(v.voiceURI);
    english.push({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      label: formatVoiceLabel(v),
      score: scoreVoice(v),
      isMaleHint: /prabhat|rishi|ravi|guy|ryan|andrew|george|daniel|david|mark|male|christopher|alex/i.test(v.name)
    });
  }
  english.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  return english.slice(0, 14);
}

export default function SpeakingPartnerPage({
  copy = {},
  user,
  onRequireAuth,
  onNavigate,
  onShowToast
}) {
  // Entry onboarding modal: Level + Category first
  const [setupComplete, setSetupComplete] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState('Intermediate');
  const [category, setCategory] = useState('Daily Routine');
  const [styleMode, setStyleMode] = useState('standard'); // standard | casual

  // Real browser speechSynthesis voices keyed by exact voiceURI
  const [voiceOptions, setVoiceOptions] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [muted, setMuted] = useState(false);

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
  const [aiNotice, setAiNotice] = useState('');

  // Locked / Subscription Popup (NO FAKE PAYMENT)
  const [subPopupOpen, setSubPopupOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payNotice, setPayNotice] = useState('');
  const [trialSecondsLeft, setTrialSecondsLeft] = useState(null);

  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const speakSeqRef = useRef(0);
  const silenceTimerRef = useRef(null);
  const speakTimerRef = useRef(null);
  const speakFallbackTimerRef = useRef(null);
  const speechUnlockedRef = useRef(false);
  const handsFreeRef = useRef(false);
  const capturedSpeechRef = useRef('');
  const sendingRef = useRef(false);
  const chatEndRef = useRef(null);

  const latestMetaRef = useRef({
    category,
    styleMode,
    level: selectedLevel,
    selectedVoiceURI,
    muted,
    user
  });
  useEffect(() => {
    latestMetaRef.current = {
      category,
      styleMode,
      level: selectedLevel,
      selectedVoiceURI,
      muted,
      user
    };
  }, [category, styleMode, selectedLevel, selectedVoiceURI, muted, user]);

  // Reliably populate available speechSynthesis voices via getVoices() + voiceschanged + short retries
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const raw = synth.getVoices() || [];
      const opts = buildVoiceOptions(raw);
      if (opts.length > 0) {
        setVoiceOptions(opts);
        setSelectedVoiceURI((prev) => {
          if (prev && opts.some((o) => o.voiceURI === prev)) return prev;
          latestMetaRef.current.selectedVoiceURI = opts[0].voiceURI;
          return opts[0].voiceURI;
        });
      }
    };
    loadVoices();
    const t1 = setTimeout(loadVoices, 250);
    const t2 = setTimeout(loadVoices, 800);
    const t3 = setTimeout(loadVoices, 1500);
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', loadVoices);
    } else {
      synth.onvoiceschanged = loadVoices;
    }
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', loadVoices);
      } else {
        synth.onvoiceschanged = null;
      }
    };
  }, []);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const clearSpeakTimer = () => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (speakFallbackTimerRef.current) {
      clearTimeout(speakFallbackTimerRef.current);
      speakFallbackTimerRef.current = null;
    }
  };

  const stopNeuralAudio = () => {
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {}
    }
    if (audioUrlRef.current) {
      try {
        URL.revokeObjectURL(audioUrlRef.current);
      } catch {}
      audioUrlRef.current = null;
    }
  };

  // Unlock mobile SpeechSynthesis + HTML5 Audio inside a direct user tap (Android Chrome & iOS Safari require this)
  const unlockMobileSpeech = () => {
    if (typeof window === 'undefined') return;
    try {
      if (!audioRef.current) {
        const a = new Audio();
        a.preload = 'auto';
        audioRef.current = a;
      }
      if ('speechSynthesis' in window) {
        const synth = window.speechSynthesis;
        synth.getVoices();
        if (synth.paused) synth.resume();
        if (!speechUnlockedRef.current) {
          const primer = new SpeechSynthesisUtterance(' ');
          primer.volume = 0;
          primer.rate = 10;
          primer.lang = 'en-IN';
          synth.speak(primer);
          speechUnlockedRef.current = true;
        }
      }
    } catch {}
  };

  const detachRecognition = () => {
    const rec = recognitionRef.current;
    const hadActive = Boolean(rec);
    recognitionRef.current = null;
    if (rec) {
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        try {
          rec.stop();
        } catch {}
      }
    }
    setIsListening(false);
    return hadActive;
  };

  const stopHandsFreeMic = () => {
    speakSeqRef.current += 1;
    handsFreeRef.current = false;
    setHandsFreeActive(false);
    clearSilenceTimer();
    clearSpeakTimer();
    detachRecognition();
    stopNeuralAudio();
    utteranceRef.current = null;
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

  // Live 5-minute free trial countdown — automatically opens Subscription screen when time expires
  useEffect(() => {
    const u = statusData?.usage;
    const s = statusData?.settings;
    if (!u || s?.is_free_enabled || u.subscription_active) {
      setTrialSecondsLeft(null);
      return undefined;
    }
    if (u.access_type === 'free_trial' && u.trial_expires_at) {
      const expireMs = new Date(u.trial_expires_at).getTime();
      const tick = () => {
        const rem = Math.max(0, Math.floor((expireMs - Date.now()) / 1000));
        setTrialSecondsLeft(rem);
        if (rem <= 0) {
          stopHandsFreeMic();
          setStatusData((prev) =>
            prev?.usage
              ? {
                  ...prev,
                  usage: {
                    ...prev.usage,
                    trial_seconds_remaining: 0,
                    trial_expired: true,
                    has_active_access: false,
                    access_type: 'locked'
                  }
                }
              : prev
          );
          setSubPopupOpen(true);
        }
      };
      tick();
      const id = setInterval(tick, 1000);
      return () => clearInterval(id);
    }
    if (u.access_type === 'free_trial') {
      setTrialSecondsLeft(Number(u.trial_seconds_remaining ?? (s?.free_trial_minutes ?? 5) * 60));
    } else {
      setTrialSecondsLeft(0);
    }
    return undefined;
  }, [statusData?.usage?.trial_expires_at, statusData?.usage?.access_type, statusData?.usage?.subscription_active, statusData?.settings?.is_free_enabled]);

  // Start the one-time free trial clock as soon as a signed-in user enters the main screen
  useEffect(() => {
    const u = statusData?.usage;
    const s = statusData?.settings;
    if (!setupComplete || !user || !u || !s) return;
    if (s.is_free_enabled || u.subscription_active) return;
    if (u.access_type === 'free_trial' && !u.trial_started_at) {
      api
        .startSpeakingPartnerTrial()
        .then((res) => {
          if (res?.usage) {
            setStatusData((prev) => ({ ...(prev || {}), settings: res.settings || prev?.settings, usage: res.usage }));
          }
        })
        .catch(() => {});
    }
  }, [setupComplete, user?.id, statusData?.usage?.trial_started_at, statusData?.usage?.access_type, statusData?.settings?.is_free_enabled]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  // Human-like Neural TTS (Groq Orpheus V1) with automatic seamless fallback to mobile-safe browser speechSynthesis
  const speakText = async (text, onFinished = null, voiceURIOverride = null) => {
    if (!text || latestMetaRef.current.muted || typeof window === 'undefined') {
      if (onFinished) onFinished();
      return;
    }

    const mySeq = ++speakSeqRef.current;
    const hadActiveMic = detachRecognition();
    clearSpeakTimer();
    stopNeuralAudio();
    utteranceRef.current = null;
    try {
      if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
        window.speechSynthesis.cancel();
      }
    } catch {}

    // 1. Try real human-like Groq Orpheus neural voice first (works natively on Android, iOS & Desktop)
    if (latestMetaRef.current.user) {
      try {
        const blob = await api.fetchSpeakingPartnerTtsBlob(text, 'troy');
        if (mySeq !== speakSeqRef.current || latestMetaRef.current.muted) return;
        if (blob && blob.size > 500) {
          const objUrl = URL.createObjectURL(blob);
          audioUrlRef.current = objUrl;
          const audio = audioRef.current || new Audio();
          audioRef.current = audio;
          audio.src = objUrl;
          audio.playbackRate = latestMetaRef.current.level === 'Beginner' ? 0.94 : 1.0;

          let finished = false;
          const doneAudio = () => {
            if (finished) return;
            finished = true;
            if (mySeq === speakSeqRef.current) {
              stopNeuralAudio();
              setIsAiSpeaking(false);
              if (onFinished) onFinished();
            }
          };
          audio.onplay = () => {
            if (mySeq === speakSeqRef.current) setIsAiSpeaking(true);
          };
          audio.onended = doneAudio;
          audio.onerror = doneAudio;
          await audio.play();
          return;
        }
      } catch {
        // Fall through cleanly to browser speechSynthesis
      }
    }

    if (mySeq !== speakSeqRef.current || latestMetaRef.current.muted) return;
    if (!('speechSynthesis' in window)) {
      if (onFinished) onFinished();
      return;
    }

    // 2. Fallback: mobile-safe browser speechSynthesis
    try {
      const synth = window.speechSynthesis;

      const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

      const runSpeak = (useSystemDefaultVoice = false) => {
        try {
          const utter = new SpeechSynthesisUtterance(text);
          utteranceRef.current = utter;

          if (!useSystemDefaultVoice) {
            const targetURI = voiceURIOverride || latestMetaRef.current.selectedVoiceURI;
            const liveVoices = synth.getVoices() || [];
            // On mobile phones, remote (localService === false) voices often hang silently — prefer local voices first
            const localVoices = liveVoices.filter((v) => v.localService);
            const pool = isMobile && localVoices.length > 0 ? localVoices : liveVoices;
            const chosenVoice =
              (!isMobile && liveVoices.find((v) => v.voiceURI === targetURI)) ||
              pool.find((v) => /en[-_]in/i.test(v.lang)) ||
              pool.find((v) => /^en[-_](us|gb)/i.test(v.lang)) ||
              pool.find((v) => /^en/i.test(v.lang)) ||
              liveVoices.find((v) => /en[-_]in/i.test(v.lang)) ||
              liveVoices.find((v) => /^en/i.test(v.lang)) ||
              null;

            if (chosenVoice) {
              utter.voice = chosenVoice;
              utter.lang = chosenVoice.lang;
            } else {
              utter.lang = 'en-IN';
            }
          } else {
            utter.lang = 'en-IN';
          }

          utter.volume = 1;
          utter.rate = latestMetaRef.current.level === 'Beginner' ? 0.9 : 0.98;
          utter.pitch = 1.0;

          let started = false;
          let finished = false;
          const finishOnce = () => {
            if (finished) return;
            finished = true;
            if (speakFallbackTimerRef.current) {
              clearTimeout(speakFallbackTimerRef.current);
              speakFallbackTimerRef.current = null;
            }
            utteranceRef.current = null;
            setIsAiSpeaking(false);
            if (onFinished) onFinished();
          };

          utter.onstart = () => {
            started = true;
            if (speakFallbackTimerRef.current) {
              clearTimeout(speakFallbackTimerRef.current);
              speakFallbackTimerRef.current = null;
            }
            setIsAiSpeaking(true);
          };
          utter.onend = finishOnce;
          utter.onerror = () => {
            if (!useSystemDefaultVoice && !started) {
              runSpeak(true);
              return;
            }
            finishOnce();
          };

          if (synth.paused) synth.resume();
          synth.speak(utter);

          // Mobile safety fallback: if chosen voice stays silent for 1.6s, retry once with default device voice
          if (!useSystemDefaultVoice) {
            speakFallbackTimerRef.current = setTimeout(() => {
              if (!started && !finished && utteranceRef.current === utter) {
                try {
                  synth.cancel();
                } catch {}
                runSpeak(true);
              }
            }, 1600);
          }
        } catch {
          utteranceRef.current = null;
          setIsAiSpeaking(false);
          if (onFinished) onFinished();
        }
      };

      // When mic was just active on Android, give audio focus 260ms to switch from mic to speaker;
      // otherwise speak immediately so direct taps (e.g. Listen button) keep the mobile user-gesture token!
      const delayMs = hadActiveMic ? (isMobile ? 280 : 120) : 0;
      if (delayMs > 0) {
        speakTimerRef.current = setTimeout(() => runSpeak(false), delayMs);
      } else {
        runSpeak(false);
      }
    } catch {
      utteranceRef.current = null;
      setIsAiSpeaking(false);
      if (onFinished) onFinished();
    }
  };

  const handleVoiceChange = (nextURI) => {
    setSelectedVoiceURI(nextURI);
    latestMetaRef.current.selectedVoiceURI = nextURI;
    if (!muted) {
      speakText(
        'Hi! I am ready to practice English with you.',
        () => {
          if (handsFreeRef.current && !sendingRef.current) {
            setTimeout(() => {
              if (handsFreeRef.current && !sendingRef.current) startRecognitionCycle();
            }, 300);
          }
        },
        nextURI
      );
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
      detachRecognition();

      const recognition = new SpeechRecognition();
      const liveVoices = window.speechSynthesis?.getVoices?.() || [];
      const activeVoice = liveVoices.find((v) => v.voiceURI === latestMetaRef.current.selectedVoiceURI);
      recognition.lang = activeVoice?.lang || 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;

      capturedSpeechRef.current = '';
      let finalSoFar = '';

      recognition.onstart = () => {
        if (recognitionRef.current !== recognition) return;
        setIsListening(true);
        setLiveTranscript('');
      };

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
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
              detachRecognition();
              handleSend(toSend);
            }
          }, 1500);
        }
      };

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return;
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
          setMicError(`Microphone error: ${event.error}. You can type below instead.`);
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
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

  // Single Toggle Mic Button: Click 1 = ON & Auto-Talk, Click 2 = OFF / Exit cleanly
  const handleToggleMic = () => {
    unlockMobileSpeech();
    if (handsFreeActive) {
      stopHandsFreeMic();
      return;
    }
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    if (!settings.is_free_enabled && usage && !usage.has_active_access) {
      setSubPopupOpen(true);
      return;
    }
    handsFreeRef.current = true;
    setHandsFreeActive(true);
    startRecognitionCycle();
  };

  const handleSend = async (textOverride = null) => {
    unlockMobileSpeech();
    const clean = String(textOverride !== null ? textOverride : inputText).trim();
    if (!clean || sendingRef.current) return;

    const { user: curUser, category: curCat, styleMode: curStyle, level: curLevel } = latestMetaRef.current;
    if (!curUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    if (!settings.is_free_enabled && usage && !usage.has_active_access) {
      stopHandsFreeMic();
      setSubPopupOpen(true);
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
          how_to_say_suggestion: res.how_to_say_suggestion || '',
          ai_reply: res.ai_reply,
          created_at: res.created_at
        }
      ]);
      if (res.ai_notice) setAiNotice(res.ai_notice);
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

      // Speak clearly in exact order: if mistake -> "You can say it like this: ..." then directly speak the AI's reply
      const spoken = res.has_error
        ? `You can say it like this: ${res.say_like_this}. ${res.ai_reply}`
        : res.ai_reply;
      speakText(spoken, restartLoopIfActive);
    } catch (err) {
      const msg = err.message || 'Could not generate AI reply. Please try again.';
      if (msg.toLowerCase().includes('free trial') || msg.toLowerCase().includes('expired')) {
        stopHandsFreeMic();
        setSubPopupOpen(true);
      }
      setChatError(msg);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  // STRICT REAL PAYMENT GATEWAY ONLY — NEVER SIMULATES OR FAKES PAYMENT
  const handlePaySixMonths = async () => {
    if (!user) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    setPayNotice('');

    if (!settings.payment_gateway_live) {
      setPayNotice('Payment gateway is currently disabled. Online checkout will be available once a live payment gateway is connected.');
      return;
    }

    setPaying(true);
    try {
      const gwOrder = await api.createSpeakingPartnerOrder();
      if (gwOrder.gatewayMode !== 'razorpay_live') {
        setPayNotice('Payment gateway is currently disabled. Only live verified gateway payments are supported.');
        return;
      }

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
        description: `AI English Speaking Partner — ${planDurationLabel} Plan`,
        order_id: gwOrder.gatewayOrderId || gwOrder.orderId,
        prefill: { name: user.name, email: user.email, contact: user.phone || '' },
        theme: { color: '#0B2545' },
        handler: async (response) => {
          try {
            const verified = await api.verifySpeakingPartnerPayment({
              gatewayMode: 'razorpay_live',
              gatewayOrderId: response.razorpay_order_id,
              gatewayPaymentId: response.razorpay_payment_id,
              gatewaySignature: response.razorpay_signature
            });
            setSubPopupOpen(false);
            setStatusData((prev) => ({ ...(prev || {}), usage: verified.usage }));
            if (onShowToast) onShowToast(verified.message || '6-Month Plan Activated!');
          } catch (vErr) {
            setPayNotice(vErr.message || 'Payment verification failed.');
          }
        }
      });
      rzp.open();
    } catch (err) {
      setPayNotice(err.message || 'Payment gateway is currently disabled.');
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
          lines.push(`1. Aise Bolo (Correction): ${m.say_like_this}`);
          if (m.correction_reason) lines.push(`   Why: ${m.correction_reason}`);
        } else {
          lines.push('1. Aise Bolo (Correction): Great! Natural & accurate.');
        }
        if (m.how_to_say_suggestion) {
          lines.push(`2. Kaise Bataya Jaye (Suggestion): ${m.how_to_say_suggestion}`);
        }
        lines.push(`3. AI Reply: ${m.ai_reply}`);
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
    free_trial_minutes: 5,
    unlock_price: 199,
    plan_duration_days: 180,
    plan_duration_label: '6 Months',
    payment_gateway_live: false
  };
  const planPrice = Number(settings.unlock_price || 199);
  const planDurationDays = Number(settings.plan_duration_days || 180);
  const planDurationLabel = settings.plan_duration_label || `${planDurationDays} Days`;
  const trialMins = Number(settings.free_trial_minutes ?? 5);
  const usage = statusData?.usage;

  const formatCountdown = (totalSec) => {
    const safe = Math.max(0, Math.floor(Number(totalSec || 0)));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getSubscriptionSummary = () => {
    if (settings.is_free_enabled) return 'Unlimited Free Mode (Enabled by Admin)';
    if (!user) return `Free Trial: ${trialMins} min included`;
    if (usage?.subscription_active && usage?.valid_till_label) {
      return `Active Plan: Valid till ${usage.valid_till_label}`;
    }
    if (usage?.subscription_expired && usage?.valid_till_label) {
      return `Plan Expired on ${usage.valid_till_label}`;
    }
    if (usage?.access_type === 'free_trial') {
      const rem = trialSecondsLeft !== null ? trialSecondsLeft : Number(usage.trial_seconds_remaining ?? trialMins * 60);
      return `Free Trial: ${formatCountdown(rem)} left`;
    }
    return settings.payment_gateway_live
      ? `Free Trial Ended — Unlock ${planDurationLabel} (₹${planPrice})`
      : 'Free Trial Ended — Payment Gateway Disabled';
  };

  return (
    <section
      id="ai-speaking-partner"
      style={{
        minHeight: '100dvh',
        height: setupComplete ? '100dvh' : 'auto',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--cream)',
        padding: setupComplete ? 0 : '20px 16px'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: setupComplete ? '100%' : 920,
          margin: setupComplete ? 0 : 'auto',
          flex: setupComplete ? 1 : 'initial',
          display: 'flex',
          flexDirection: 'column',
          minHeight: setupComplete ? '100dvh' : 'auto'
        }}
      >
        {/* ENTRY ONBOARDING MODAL: Level + Category First */}
        {!setupComplete ? (
          <div className="card" style={{ padding: 'clamp(20px, 4vw, 32px)', border: '2px solid #F59E0B' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <img
                  src="/favicon.png"
                  alt="Fluent Personality"
                  style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'contain' }}
                />
                <span className="badge badge-amber">AI English Speaking Partner</span>
                {(() => {
                  const s = getPracticeStreak(user?.streak_days || 0);
                  return (
                    <span className={`streak-pill ${s.practicedToday ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: '0.76rem' }}>
                      <Flame size={14} />
                      <span>{s.count > 0 ? `${s.count}-Day Streak` : 'Daily Streak'}</span>
                    </span>
                  );
                })()}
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
                onClick={() => {
                  unlockMobileSpeech();
                  recordPracticeActivity(user?.streak_days || 0);
                  setSetupComplete(true);
                }}
              >
                <Mic size={16} /> Start Practicing ({selectedLevel} • {category})
              </button>
            </div>
          </div>
        ) : (
          /* CLEAN, DISTRACTION-FREE FULL-PAGE MAIN SCREEN */
          <div
            style={{
              padding: 0,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              height: '100dvh',
              background: 'var(--white)'
            }}
          >
            {/* TOP BAR: Back Home + Style Mode + Real Browser Voice Output Selector + Mute/Unmute + Settings (⚙️) */}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  aria-label="Back to Home"
                  title="Back to Home"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: 'rgba(255,255,255,0.1)',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <ArrowLeft size={16} />
                </button>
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

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (!muted) {
                      speakSeqRef.current += 1;
                      stopNeuralAudio();
                      setIsAiSpeaking(false);
                      window.speechSynthesis?.cancel();
                    } else {
                      unlockMobileSpeech();
                    }
                    setMuted((m) => !m);
                  }}
                  aria-label={muted ? 'Unmute AI Voice' : 'Mute AI Voice'}
                  title={muted ? 'Unmute Voice' : 'Mute Voice'}
                  style={{
                    height: 36,
                    padding: '0 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: muted ? 'rgba(239,68,68,0.28)' : 'rgba(255,255,255,0.12)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  <span>{muted ? 'Muted' : 'Voice ON'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open Settings"
                  title="Settings (Level, Category, Plan Status, Export)"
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

            {/* Compact Context Bar */}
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

            {/* CHAT AREA: STRICT 3-STEP FLOW (1. Aise Bolo -> 2. Kaise Bataya Jaye -> 3. Reply) */}
            <div
              style={{
                padding: 18,
                flex: 1,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                background: 'var(--cream)'
              }}
            >
              {aiNotice && (
                <div style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '0.78rem', color: 'var(--navy)' }}>
                  ℹ️ {aiNotice}
                </div>
              )}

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
                  <p style={{ margin: '0 auto 14px', maxWidth: 480, fontSize: '0.9rem', lineHeight: 1.6 }}>
                    Tap the <strong>Mic button once</strong> for hands-free talking (auto-sends on pause &amp; auto-resumes after AI speaks). Tap it a <strong>second time</strong> to stop.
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
                          maxWidth: '90%',
                          borderRadius: '16px 16px 16px 4px',
                          background: 'var(--white)',
                          border: '1px solid var(--border)',
                          overflow: 'hidden',
                          boxShadow: 'var(--shadow-sm)'
                        }}
                      >
                        {/* STEP 1: CORRECTION ("Aise Bolo") */}
                        {m.has_error && (
                          <div
                            style={{
                              padding: '11px 15px',
                              background: 'rgba(245, 158, 11, 0.14)',
                              borderBottom: '1px solid rgba(245, 158, 11, 0.38)'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#B45309' }}>
                                1. Aise Bolo (Correction)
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
                                {m.correction_reason}
                              </div>
                            )}
                          </div>
                        )}

                        {/* STEP 2: SUGGESTION ("Kaise Bataya Jaye") */}
                        {m.how_to_say_suggestion && (
                          <div
                            style={{
                              padding: '10px 15px',
                              background: 'rgba(11, 37, 69, 0.05)',
                              borderBottom: '1px solid var(--border)'
                            }}
                          >
                            <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--navy)', display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                              <Lightbulb size={13} color="#F59E0B" /> Kaise Bataya Jaye (Suggestion)
                            </div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--slate)', lineHeight: 1.5 }}>
                              {m.how_to_say_suggestion}
                            </div>
                          </div>
                        )}

                        {/* STEP 3: CONVERSATIONAL REPLY */}
                        <div style={{ padding: '11px 15px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--emerald)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              {!m.has_error && <CheckCircle2 size={13} />} AI Reply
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
                  AI Speaking Partner is reviewing &amp; replying...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Live Status & Clear Error Alerts (No duplicate Stop button here) */}
            {(handsFreeActive || liveTranscript || isListening || isAiSpeaking || micError || chatError) && (
              <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', background: 'var(--white)', display: 'grid', gap: 4 }}>
                {handsFreeActive && (
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: isAiSpeaking ? 'var(--navy)' : '#059669' }}>
                    {isAiSpeaking
                      ? '🔊 AI Speaking... Mic will auto-resume right after (tap Mic to exit)'
                      : isListening
                      ? '🎙️ Hands-Free Mic ON — Pause ~1.5s to auto-send (tap Mic again to turn OFF)'
                      : '⏳ Hands-Free Active...'}
                  </div>
                )}
                {(isListening || liveTranscript) && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--navy)' }}>
                    <strong style={{ color: '#D97706' }}>You said: </strong>
                    <span>{liveTranscript || 'Listening...'}</span>
                  </div>
                )}
                {micError && (
                  <div role="alert" style={{ fontSize: '0.82rem', color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <AlertCircle size={14} /> {micError}
                  </div>
                )}
                {chatError && (
                  <div role="alert" style={{ fontSize: '0.82rem', color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <AlertCircle size={14} /> {chatError}
                  </div>
                )}
              </div>
            )}

            {/* BOTTOM COMPOSER: ONLY ONE SINGLE TOGGLE MIC BUTTON + TEXT FALLBACK INPUT */}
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
                gap: 10,
                alignItems: 'center'
              }}
            >
              <button
                type="button"
                onClick={handleToggleMic}
                aria-pressed={handsFreeActive}
                aria-label={handsFreeActive ? 'Turn Mic OFF' : 'Turn Mic ON (Hands-Free)'}
                title={handsFreeActive ? 'Click to turn Mic OFF & exit hands-free' : 'Click to turn Mic ON (auto-send on pause)'}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  border: handsFreeActive ? '2px solid #EF4444' : '2px solid #F59E0B',
                  background: handsFreeActive ? '#DC2626' : '#0B2545',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                {handsFreeActive ? <MicOff size={20} /> : <Mic size={20} color="#F59E0B" />}
              </button>

              <input
                type="text"
                className="input"
                style={{ flex: 1 }}
                placeholder={
                  handsFreeActive
                    ? 'Hands-free Mic ON — just speak (or tap Mic again to exit)...'
                    : user
                    ? 'Tap Mic to talk hands-free, or type & press Enter...'
                    : 'Sign in to start practicing...'
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={sending}
              />
            </form>
          </div>
        )}
      </div>

      {/* SETTINGS (⚙️) DRAWER */}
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

            {/* Subscription Status & Validity */}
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
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={() => {
                    setSettingsOpen(false);
                    setSubPopupOpen(true);
                  }}
                >
                  <CreditCard size={14} /> {planDurationLabel} Plan (₹{planPrice})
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

            {/* Actions */}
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

      {/* LOCKED / SUBSCRIPTION PLAN POPUP (STRICTLY DISABLED UNTIL REAL GATEWAY IS CONNECTED) */}
      {subPopupOpen && !settings.is_free_enabled && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI Speaking Partner Subscription Plan"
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
                <Lock size={12} /> {planDurationLabel} Unlimited Plan
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubPopupOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <h3 style={{ margin: '0 0 6px', fontSize: '1.32rem', color: 'var(--navy)' }}>
              {usage?.subscription_expired ? 'Subscription Expired' : `${trialMins}-Minute Free Trial Complete`}
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--slate)', lineHeight: 1.55 }}>
              {usage?.subscription_expired
                ? 'Your previous AI Speaking Partner plan has expired.'
                : `Your one-time ${trialMins}-minute free trial is complete.`}
              {settings.payment_gateway_live
                ? ` Subscribe below to get full unlimited access for ${planDurationLabel} (${planDurationDays} days).`
                : ' Online payment is currently disabled while our live payment gateway is being connected.'}
            </p>

            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
                color: '#FFFFFF',
                marginBottom: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>
                  AI Speaking Partner — {planDurationLabel} Plan
                </div>
                <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#FDE68A' }}>₹{planPrice}</div>
              </div>
              <span className="badge badge-amber">
                {settings.payment_gateway_live ? `Valid ${planDurationDays} Days` : 'Payment Disabled'}
              </span>
            </div>

            {(payNotice || !settings.payment_gateway_live) && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: 'var(--navy)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  marginBottom: 14
                }}
              >
                {payNotice || 'Payment gateway is currently disabled. Please contact Admin or check back once live payments are active.'}
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary"
              style={{
                width: '100%',
                justifyContent: 'center',
                opacity: settings.payment_gateway_live ? 1 : 0.65,
                cursor: settings.payment_gateway_live ? 'pointer' : 'not-allowed'
              }}
              disabled={paying || !settings.payment_gateway_live}
              onClick={handlePaySixMonths}
            >
              <CreditCard size={16} />{' '}
              {!settings.payment_gateway_live
                ? 'Payment Gateway Disabled (Coming Soon)'
                : paying
                ? 'Connecting Payment Gateway...'
                : `Pay ₹${planPrice} & Unlock ${planDurationLabel}`}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
