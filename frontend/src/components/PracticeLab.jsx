import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookMarked, CheckCircle2, Flame, MessageSquareQuote, Mic, PenTool, RefreshCw, Save, Sparkles, Square, Volume2 } from 'lucide-react';
import { api } from '../api';
import { getPracticeStreak, recordPracticeActivity } from '../utils/practiceStreak';

const SPEAKING_PROMPTS = [
  'Introduce yourself in 60 seconds as if you are meeting a senior client for the first time.',
  'Describe a difficult challenge you overcame at work or college and what you learned.',
  'Explain your favorite book, movie, or habit and why everyone should try it.',
  'Pitch a new idea to your manager using the PREP (Point, Reason, Example, Point) structure.',
  'Talk about how technology has changed the way we communicate in daily life.'
];

const WRITING_TEMPLATES = [
  {
    label: 'Interview Follow-Up Email',
    prompt: 'Write a polite follow-up email 24 hours after an interview.',
    starter:
      'Subject: Thank you for the conversation — [Your Name]\n\nHi [Interviewer Name],\n\nThank you for speaking with me yesterday about the [Role] position. I enjoyed learning about your upcoming projects and am excited about how my communication and problem-solving skills can contribute.\n\nPlease let me know if you need any additional details.\n\nWarm regards,\n[Your Name]'
  },
  {
    label: 'Project Delay Update (BLUF)',
    prompt: 'Inform your manager or client clearly about a 2-day timeline adjustment.',
    starter:
      'Subject: Updated delivery timeline for [Project Name]\n\nHi [Name],\n\nTo ensure full quality testing, the final deliverable for [Project Name] will now be ready by Thursday, 5 PM instead of Tuesday.\n\nNext steps: Core modules are complete, and QA checks are underway today. I will share a preview tomorrow morning.\n\nBest,\n[Your Name]'
  },
  {
    label: 'Polite Declining / Saying No',
    prompt: 'Decline an extra request respectfully while protecting your priorities.',
    starter:
      'Hi [Name],\n\nThank you for thinking of me for this task. At the moment, my priority is completing [Current Project] by Friday, so I will not be able to take this on this week.\n\nIf it can wait until Monday, I would be happy to revisit it.\n\nBest regards,\n[Your Name]'
  }
];

const VOCAB_CARDS = [
  {
    word: 'Articulate',
    pos: 'Adjective / Verb',
    phonetic: '/ɑːrˈtɪk.jə.lət/',
    meaning: 'Able to express thoughts and ideas clearly, fluently, and effectively.',
    example: 'She gave an articulate presentation that convinced the entire board.'
  },
  {
    word: 'Concise',
    pos: 'Adjective',
    phonetic: '/kənˈsaɪs/',
    meaning: 'Giving a lot of information clearly and in a few words; brief but comprehensive.',
    example: 'Keep your status emails concise so busy managers can read them in 20 seconds.'
  },
  {
    word: 'Poise',
    pos: 'Noun',
    phonetic: '/pɔɪz/',
    meaning: 'Graceful and elegant bearing; calm confidence under pressure.',
    example: 'Even during tough Q&A, he answered every question with remarkable poise.'
  },
  {
    word: 'Empathy',
    pos: 'Noun',
    phonetic: '/ˈem.pə.θi/',
    meaning: 'The ability to understand and share the feelings and perspective of another person.',
    example: 'Active listening builds empathy and instant trust in client conversations.'
  },
  {
    word: 'Persuasive',
    pos: 'Adjective',
    phonetic: '/pərˈsweɪ.sɪv/',
    meaning: 'Good at convincing someone to do or believe something through reasoning.',
    example: 'Backing your opinion with a real example makes your argument far more persuasive.'
  },
  {
    word: 'Resilient',
    pos: 'Adjective',
    phonetic: '/rɪˈzɪl.i.ənt/',
    meaning: 'Able to recover quickly from difficulties or setbacks.',
    meaning_hi: 'कठिनाइयों से जल्दी उबरकर आगे बढ़ने की क्षमता रखने वाला।',
    example: 'Resilient speakers treat small mistakes as feedback rather than failure.',
    example_hi: 'मजबूत वक्ता छोटी गलतियों को असफलता नहीं बल्कि सीख मानते हैं।'
  }
];

const IDIOM_CARDS = [
  {
    word: 'Break the ice',
    pos: 'Idiom',
    category: 'Daily Use',
    meaning: 'To do or say something to relieve tension and start a friendly conversation.',
    meaning_hi: 'चुप्पी तोड़ना और बातचीत की सहज शुरुआत करना।',
    example: 'She told a light joke to break the ice before the client meeting.',
    example_hi: 'क्लाइंट मीटिंग से पहले माहौल हल्का करने के लिए उन्होंने एक हल्का मजाक किया।'
  },
  {
    word: 'Hit the nail on the head',
    pos: 'Idiom',
    category: 'Interview & Corporate',
    meaning: 'To describe or identify a problem or solution with exact accuracy.',
    meaning_hi: 'बिल्कुल सटीक बात कहना या सही कारण पकड़ लेना।',
    example: 'You hit the nail on the head with your analysis of the presentation.',
    example_hi: 'प्रेजेंटेशन के अपने विश्लेषण में आपने बिल्कुल सटीक बात कही।'
  },
  {
    word: 'Go the extra mile',
    pos: 'Idiom',
    category: 'Personality & Communication',
    meaning: 'To make an extra effort beyond what is expected to achieve great results.',
    meaning_hi: 'अपेक्षा से बढ़कर अतिरिक्त मेहनत और प्रयास करना।',
    example: 'Employers value candidates who go the extra mile to solve problems.',
    example_hi: 'कंपनियाँ उन उम्मीदवारों को महत्व देती हैं जो समस्या सुलझाने के लिए अतिरिक्त प्रयास करते हैं।'
  }
];

const PHRASE_CARDS = [
  {
    word: 'In a nutshell',
    pos: 'Phrase',
    category: 'Daily Use',
    meaning: 'In the fewest possible words; briefly and clearly summarized.',
    meaning_hi: 'संक्षेप में; कम से कम शब्दों में सार बताना।',
    example: 'In a nutshell, daily 10-minute speaking practice builds lasting fluency.',
    example_hi: 'संक्षेप में कहें तो रोज़ 10 मिनट बोलने का अभ्यास स्थायी फ्लुएंसी बनाता है।'
  },
  {
    word: 'On the same page',
    pos: 'Phrase',
    category: 'Interview & Corporate',
    meaning: 'Having a shared understanding or agreement about a plan or situation.',
    meaning_hi: 'एक ही समझ या सहमति पर होना।',
    example: 'Let us have a quick call so the entire team is on the same page.',
    example_hi: 'आइए एक छोटी कॉल कर लें ताकि पूरी टीम एक ही समझ पर रहे।'
  },
  {
    word: 'Take it with a pinch of salt',
    pos: 'Phrase',
    category: 'Personality & Communication',
    meaning: 'To view a claim or rumor with healthy skepticism rather than accepting it blindly.',
    meaning_hi: 'किसी बात पर आँख मूंदकर भरोसा न करके थोड़ा संदेह रखना।',
    example: 'Always take social media rumors with a pinch of salt.',
    example_hi: 'सोशल मीडिया की अफवाहों पर हमेशा थोड़ा संदेह रखकर ही विचार करें।'
  }
];

const DEFAULT_FILLER_WORDS = [
  'at the end of the day',
  'you know',
  'i mean',
  'kind of',
  'sort of',
  'um',
  'uh',
  'er',
  'ah',
  'like',
  'actually',
  'basically',
  'literally',
  'so',
  'well',
  'right',
  'okay',
  'hmm',
  'mhm'
];

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function analyzeFillerWords(rawText, fillerList = DEFAULT_FILLER_WORDS) {
  const text = String(rawText || '').trim();
  if (!text) return { total: 0, breakdown: [] };

  const normalizedList = Array.from(
    new Set(
      (Array.isArray(fillerList) && fillerList.length > 0 ? fillerList : DEFAULT_FILLER_WORDS)
        .map((w) => String(typeof w === 'string' ? w : w?.word || '').trim().toLowerCase())
        .filter(Boolean)
    )
  ).sort((a, b) => b.length - a.length); // match longer multi-word phrases first

  const counts = {};
  let remaining = ` ${text.toLowerCase()} `;

  for (const phrase of normalizedList) {
    const escaped = escapeRegExp(phrase);
    // Safe word/phrase boundary regex compatible with all mobile browsers & WebViews
    const re = new RegExp(`(^|[^a-z0-9-])(${escaped})(?=$|[^a-z0-9-])`, 'gi');
    remaining = remaining.replace(re, (full, prefix) => {
      counts[phrase] = (counts[phrase] || 0) + 1;
      return `${prefix} `;
    });
  }

  const breakdown = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({ word, count }));
  const total = breakdown.reduce((sum, item) => sum + item.count, 0);
  return { total, breakdown };
}

export default function PracticeLab({
  copy,
  user,
  vocabCards = [],
  speakingTopics = [],
  fillerWords = [],
  masteredWords = [],
  onMasteredChange,
  onRequireAuth,
  onLogSaved,
  standalone = false,
  initialTab = 'speaking',
  onBack,
  onOpenVocabPage
}) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const VALID_TABS = ['speaking', 'writing', 'vocab', 'idioms', 'phrases'];
  const [tab, setTab] = useState(() => {
    if (VALID_TABS.includes(initialTab)) {
      return initialTab;
    }
    try {
      const qTab = new URLSearchParams(window.location.search).get('tab');
      if (VALID_TABS.includes(qTab)) return qTab;
    } catch {
      // ignore
    }
    return 'speaking';
  });

  useEffect(() => {
    if (VALID_TABS.includes(initialTab)) {
      setTab(initialTab);
    }
  }, [initialTab]);
  const [liveFillerWords, setLiveFillerWords] = useState(DEFAULT_FILLER_WORDS);

  useEffect(() => {
    if (Array.isArray(fillerWords) && fillerWords.length > 0) {
      setLiveFillerWords(fillerWords.map((f) => (typeof f === 'string' ? f : f.word)).filter(Boolean));
      return;
    }
    let active = true;
    api
      .getFillerWords(false)
      .then((res) => {
        if (active && Array.isArray(res?.fillerWords) && res.fillerWords.length > 0) {
          setLiveFillerWords(res.fillerWords.map((f) => f.word).filter(Boolean));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fillerWords]);

  const activeTopics =
    Array.isArray(speakingTopics) && speakingTopics.length > 0
      ? speakingTopics.map((t) => t.topic)
      : SPEAKING_PROMPTS;
  const allCards = Array.isArray(vocabCards) ? vocabCards : [];
  const vocabOnlyList = allCards.filter((c) => !c?.card_type || c.card_type === 'vocabulary');
  const idiomsOnlyList = allCards.filter((c) => c?.card_type === 'idiom');
  const phrasesOnlyList = allCards.filter((c) => c?.card_type === 'phrase');

  const activeVocabList =
    tab === 'idioms'
      ? idiomsOnlyList.length > 0
        ? idiomsOnlyList
        : IDIOM_CARDS
      : tab === 'phrases'
      ? phrasesOnlyList.length > 0
        ? phrasesOnlyList
        : PHRASE_CARDS
      : vocabOnlyList.length > 0
      ? vocabOnlyList
      : VOCAB_CARDS;

  const isFlipCardTab = tab === 'vocab' || tab === 'idioms' || tab === 'phrases';
  const cardTabMeta =
    tab === 'idioms'
      ? { plural: 'Idioms', singular: 'Idiom', searchPlaceholder: 'Search idiom, meaning, or example...' }
      : tab === 'phrases'
      ? { plural: 'Phrases', singular: 'Phrase', searchPlaceholder: 'Search phrase, meaning, or example...' }
      : { plural: 'Vocabulary', singular: 'Word', searchPlaceholder: 'Search word, meaning, or example...' };

  // Speaking state
  const [promptIdx, setPromptIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [streak, setStreak] = useState(() => getPracticeStreak(user?.streak_days || 0));

  useEffect(() => {
    setStreak(getPracticeStreak(user?.streak_days || 0));
  }, [user?.streak_days]);

  const markPracticedToday = () => {
    setStreak(recordPracticeActivity(user?.streak_days || 0));
  };
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioData, setAudioData] = useState('');
  const [spokenNotes, setSpokenNotes] = useState('');
  const [speakStatus, setSpeakStatus] = useState('');
  const [speechNotice, setSpeechNotice] = useState('');
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef('');
  const recordingRef = useRef(false);
  const latestNotesRef = useRef('');

  // Writing state
  const [writingPrompt, setWritingPrompt] = useState(WRITING_TEMPLATES[0].prompt);
  const [writingText, setWritingText] = useState(WRITING_TEMPLATES[0].starter);
  const [writeStatus, setWriteStatus] = useState('');

  // Vocab state (alphabetical A-Z sorting + category filter + letter filter + search + 10 items per page)
  const [flipped, setFlipped] = useState({});
  const [speakingCardWord, setSpeakingCardWord] = useState('');
  const [vocabSearch, setVocabSearch] = useState('');
  const [vocabCategory, setVocabCategory] = useState('All');
  const [vocabLetter, setVocabLetter] = useState('All');
  const [vocabPage, setVocabPage] = useState(1);

  useEffect(() => {
    setVocabSearch('');
    setVocabCategory('All');
    setVocabLetter('All');
    setVocabPage(1);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setSpeakingCardWord('');
  }, [tab]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    };
  }, []);

  const handleSpeakCard = (card, e) => {
    e.stopPropagation();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (speakingCardWord === card.word && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setSpeakingCardWord('');
        return;
      }
      window.speechSynthesis.cancel();
      const text = card.example ? `${card.word}. ${card.example}` : card.word;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-IN';
      utter.rate = 0.92;
      utter.onstart = () => setSpeakingCardWord(card.word);
      utter.onend = () => setSpeakingCardWord('');
      utter.onerror = () => setSpeakingCardWord('');
      setSpeakingCardWord(card.word);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeakingCardWord('');
    }
  };
  const VOCAB_PER_PAGE = 10;
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  const sortedVocabList = [...activeVocabList].sort((a, b) =>
    String(a.word || '').trim().localeCompare(String(b.word || '').trim(), 'en', { sensitivity: 'base' })
  );

  const vocabCategories = Array.from(
    new Set(sortedVocabList.map((v) => String(v.category || 'General').trim()).filter(Boolean))
  );

  const categoryFilteredVocab =
    vocabCategory === 'All'
      ? sortedVocabList
      : sortedVocabList.filter((v) => String(v.category || 'General').trim() === vocabCategory);

  const availableLetters = new Set(
    categoryFilteredVocab.map((v) => String(v.word || '').trim().charAt(0).toUpperCase()).filter(Boolean)
  );

  const filteredVocab = categoryFilteredVocab.filter((v) => {
    if (vocabLetter !== 'All') {
      const firstChar = String(v.word || '').trim().charAt(0).toUpperCase();
      if (firstChar !== vocabLetter) return false;
    }
    const q = vocabSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(v.word || '').toLowerCase().includes(q) ||
      String(v.pos || '').toLowerCase().includes(q) ||
      String(v.category || '').toLowerCase().includes(q) ||
      String(v.meaning || '').toLowerCase().includes(q) ||
      String(v.meaning_hi || '').toLowerCase().includes(q) ||
      String(v.example || '').toLowerCase().includes(q) ||
      String(v.example_hi || '').toLowerCase().includes(q)
    );
  });
  const totalVocabPages = Math.max(1, Math.ceil(filteredVocab.length / VOCAB_PER_PAGE));
  const safeVocabPage = Math.min(vocabPage, totalVocabPages);
  const paginatedVocab = filteredVocab.slice(
    (safeVocabPage - 1) * VOCAB_PER_PAGE,
    safeVocabPage * VOCAB_PER_PAGE
  );

  const safePromptIdx = promptIdx % activeTopics.length;
  const currentPromptText = activeTopics[safePromptIdx] || SPEAKING_PROMPTS[0];

  useEffect(() => {
    latestNotesRef.current = spokenNotes;
  }, [spokenNotes]);

  useEffect(() => {
    return () => {
      recordingRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const startSpeechRecognition = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechNotice('Live speech-to-text is not supported by this mobile browser. Try Chrome/Safari or type/paste your transcript below.');
      return false;
    }
    setSpeechNotice('');
    try {
      const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
      const rec = new SpeechRec();
      // On Android Chrome, continuous=false with auto-restart avoids duplicated chunks & audio lockups
      rec.continuous = !isMobile;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.lang = 'en-IN';
      finalTranscriptRef.current = latestNotesRef.current.trim();

      rec.onresult = (event) => {
        let sessionFinal = '';
        let sessionInterim = '';
        // Rebuild full session transcript from index 0 to prevent Android Chrome duplication
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          const chunk = res[0]?.transcript || '';
          if (res.isFinal) {
            sessionFinal += chunk + ' ';
          } else {
            sessionInterim += chunk + ' ';
          }
        }
        const combined = [
          finalTranscriptRef.current.trim(),
          sessionFinal.trim(),
          sessionInterim.trim()
        ]
          .filter(Boolean)
          .join(' ')
          .replace(/\s+/g, ' ');
        latestNotesRef.current = combined;
        setSpokenNotes(combined);
      };

      rec.onerror = (event) => {
        const errCode = event?.error;
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          setSpeechNotice('Microphone permission blocked. Allow mic access in browser settings or type your transcript below.');
          recordingRef.current = false;
        } else if (errCode === 'audio-capture') {
          setSpeechNotice('Microphone is busy in another app. Close other mic apps or type your transcript below.');
        } else if (errCode && errCode !== 'no-speech' && errCode !== 'aborted') {
          setSpeechNotice('Live transcript paused on this browser—type or paste your transcript below to check filler words.');
        }
      };

      rec.onend = () => {
        if (recordingRef.current && recognitionRef.current === rec) {
          // Commit latest transcript as the base before restarting next utterance
          finalTranscriptRef.current = latestNotesRef.current.trim();
          setTimeout(() => {
            if (!recordingRef.current || recognitionRef.current !== rec) return;
            try {
              rec.start();
            } catch {
              // ignore restart error
            }
          }, isMobile ? 120 : 50);
        }
      };

      recognitionRef.current = rec;
      rec.start();
      return true;
    } catch {
      setSpeechNotice('Live transcript unavailable on this browser—type or paste your transcript below to check filler words.');
      return false;
    }
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          stopRecording();
          return 0;
        }
        return prev - 1;
      });
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  };

  const startRecording = async () => {
    setSpeakStatus('');
    setSpeechNotice('');
    setAudioUrl('');
    setAudioData('');
    setElapsedSec(0);
    setSecondsLeft(60);
    recordingRef.current = true;
    setRecording(true);
    startTimer();

    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    // Start SpeechRecognition synchronously inside the user tap gesture (critical for mobile browsers!)
    const speechStarted = startSpeechRecognition();

    // On mobile browsers, simultaneous MediaRecorder locks the hardware mic and breaks SpeechRecognition.
    // Run MediaRecorder on desktop, or on mobile only if SpeechRecognition isn't available.
    if (isMobile && speechStarted) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!recordingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string' && reader.result.length < 2500000) {
            setAudioData(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      mr.start();
    } catch {
      if (!speechStarted) {
        setSpeakStatus('Microphone access denied or unavailable. You can still run the 60s timer & log your reflection below.');
      }
    }
  };

  const stopRecording = () => {
    recordingRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    const finalized = latestNotesRef.current.trim();
    finalTranscriptRef.current = finalized;
    setSpokenNotes(finalized);
    setRecording(false);
  };

  // Compute speaking metrics dynamically on every transcript/notes or timer update
  const noteWords = spokenNotes.trim() ? spokenNotes.trim().split(/\s+/).length : 0;
  const fillerAnalysis = analyzeFillerWords(spokenNotes, liveFillerWords);
  const fillerCount = fillerAnalysis.total;
  const durationUsed = elapsedSec > 0 ? elapsedSec : Math.max(0, 60 - secondsLeft);
  const wpmBaseSec = durationUsed > 0 ? durationUsed : Math.max(5, Math.round(noteWords / 2));
  const estimatedWpm = noteWords > 0 ? Math.round((noteWords / wpmBaseSec) * 60) : elapsedSec > 5 ? 124 : 0;

  const handleSaveSpeaking = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      const content =
        spokenNotes.trim() ||
        `Recorded ${durationUsed}s speaking session on prompt #${promptIdx + 1}.`;
      await api.savePracticeLog({
        type: 'speaking',
        prompt: currentPromptText,
        content,
        metrics: {
          durationSec: durationUsed,
          estimatedWpm,
          fillerCount
        },
        audioData
      });
      setSpeakStatus('Speaking session saved to your Learning Portal!');
      if (onLogSaved) onLogSaved();
    } catch (err) {
      setSpeakStatus(err.message);
    }
  };

  // Writing diagnostics
  const words = writingText.trim() ? writingText.trim().split(/\s+/) : [];
  const sentences = writingText.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgSentenceLen = sentences.length ? Math.round(words.length / sentences.length) : 0;
  const passiveMatches = writingText.match(/\b(was|were|is|are|been)\s+\w+ed\b/gi) || [];
  const fillerWriteMatches = writingText.match(/\b(very|really|just|actually|kind of|sort of)\b/gi) || [];
  const slangMatches = writingText.match(/\b(u|ur|pls|plz|asap|thx|omg|btw|gonna|wanna)\b/gi) || [];
  const lowercaseIMatches = writingText.match(/(?:^|\s)i(?=\s|'|$)/g) || [];
  const missingEndPunctuation = writingText.trim().length > 15 && !/[.!?]$/.test(writingText.trim());
  const clarityScore = Math.max(
    35,
    Math.min(
      98,
      95 -
        Math.max(0, avgSentenceLen - 18) * 2 -
        fillerWriteMatches.length * 3 -
        passiveMatches.length * 2 -
        slangMatches.length * 7 -
        lowercaseIMatches.length * 5 -
        (missingEndPunctuation ? 6 : 0)
    )
  );
  const detectedTone =
    slangMatches.length > 0
      ? 'Casual / Informal'
      : /thank|warm|regards|happy|appreciate/i.test(writingText)
      ? 'Warm & Professional'
      : /urgent|immediately|must|deadline/i.test(writingText)
      ? 'Direct & Assertive'
      : 'Neutral & Informative';

  const handleSaveWriting = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      await api.savePracticeLog({
        type: 'writing',
        prompt: writingPrompt,
        content: writingText,
        metrics: {
          wordCount: words.length,
          clarityScore,
          tone: detectedTone
        }
      });
      setWriteStatus('Writing draft saved to your Learning Portal!');
      if (onLogSaved) onLogSaved();
      markPracticedToday();
    } catch (err) {
      setWriteStatus(err.message);
    }
  };

  const handleMasterToggle = async (word, e) => {
    e.stopPropagation();
    markPracticedToday();
    if (!user) {
      onRequireAuth();
      return;
    }
    const next = !masteredWords.includes(word);
    try {
      await api.toggleVocab(word, next);
      if (onMasteredChange) onMasteredChange(word, next);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section
      className="section"
      id="lab"
      style={standalone ? { minHeight: '100dvh', padding: '20px 0 48px' } : undefined}
    >
      <div className="container">
        {standalone && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => (onBack ? onBack() : window.history.back())}
              aria-label="Go back"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <div className={`streak-pill ${streak.practicedToday ? 'active' : ''}`} title="Practice daily to grow your English fluency streak">
              <Flame size={15} />
              <span>
                {streak.count > 0
                  ? `${streak.count}-Day Streak${streak.practicedToday ? ' · Active Today' : ''}`
                  : 'Start Your Daily Streak'}
              </span>
            </div>
          </div>
        )}

        <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          <div>
            <div className="section-eyebrow">Daily Skill Gym</div>
            <HeadingTag className="section-title" style={{ marginBottom: 6 }}>{copy.labTitle}</HeadingTag>
            <p className="section-desc" style={{ margin: 0 }}>{copy.labDesc}</p>
          </div>
          {!standalone && (
            <div className={`streak-pill ${streak.practicedToday ? 'active' : ''}`} title="Practice daily to grow your English fluency streak">
              <Flame size={15} />
              <span>
                {streak.count > 0
                  ? `${streak.count}-Day Streak${streak.practicedToday ? ' · Active Today' : ''}`
                  : 'Start Your Daily Streak'}
              </span>
            </div>
          )}
        </div>

        {/* Sleek Royal Navy & Gold 3-Mode Selector */}
        <div className="pl-mode-strip" role="tablist" aria-label="Practice modes">
          <button type="button" role="tab" aria-selected={tab === 'speaking'} className={`pl-mode-card ${tab === 'speaking' ? 'active' : ''}`} onClick={() => setTab('speaking')}>
            <span className="pl-mode-icon"><Mic size={18} /></span>
            <span className="pl-mode-text">
              <strong>{copy.labTabSpeaking || 'Speaking Practice'}</strong>
              <small>60s Fluency &amp; WPM</small>
            </span>
          </button>

          <button type="button" role="tab" aria-selected={tab === 'writing'} className={`pl-mode-card ${tab === 'writing' ? 'active' : ''}`} onClick={() => setTab('writing')}>
            <span className="pl-mode-icon"><PenTool size={18} /></span>
            <span className="pl-mode-text">
              <strong>{copy.labTabWriting || 'Writing Studio'}</strong>
              <small>Templates &amp; Clarity</small>
            </span>
          </button>

          <button type="button" role="tab" aria-selected={tab === 'vocab'} className={`pl-mode-card ${tab === 'vocab' ? 'active' : ''}`} onClick={() => setTab('vocab')}>
            <span className="pl-mode-icon"><BookMarked size={18} /></span>
            <span className="pl-mode-text">
              <strong>{copy.labTabVocab || 'Vocabulary Flip Cards'}</strong>
              <small>A–Z Power Words</small>
            </span>
          </button>

          <button type="button" role="tab" aria-selected={tab === 'idioms'} className={`pl-mode-card ${tab === 'idioms' ? 'active' : ''}`} onClick={() => setTab('idioms')}>
            <span className="pl-mode-icon"><MessageSquareQuote size={18} /></span>
            <span className="pl-mode-text">
              <strong>Idioms Cards</strong>
              <small>Smart Expressions</small>
            </span>
          </button>

          <button type="button" role="tab" aria-selected={tab === 'phrases'} className={`pl-mode-card ${tab === 'phrases' ? 'active' : ''}`} onClick={() => setTab('phrases')}>
            <span className="pl-mode-icon"><Sparkles size={18} /></span>
            <span className="pl-mode-text">
              <strong>Phrases Cards</strong>
              <small>Daily Conversations</small>
            </span>
          </button>
        </div>

        {tab === 'speaking' && (
          <div className="pl-work-grid">
            <div className="card pl-panel-light">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <span className="badge badge-amber">{copy.labDrillBadge || '60-Second Fluency Drill'}</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setPromptIdx((i) => (i + 1) % activeTopics.length)}
                >
                  <RefreshCw size={14} /> {copy.labNewTopic || 'New Topic'}
                </button>
              </div>
              <h3 style={{ margin: '0 0 16px', fontSize: '1.22rem', lineHeight: 1.38 }}>{currentPromptText}</h3>

              <div className="pl-timer-console">
                <div className={`pl-timer-digits ${secondsLeft <= 10 ? 'is-urgent' : ''}`}>
                  00:{String(secondsLeft).padStart(2, '0')}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {!recording ? (
                    <button type="button" className="btn btn-primary" onClick={startRecording}>
                      <Mic size={16} /> {copy.labStartSpeaking || 'Start Speaking'}
                    </button>
                  ) : (
                    <button type="button" className="btn" style={{ background: 'var(--rose)', color: '#fff' }} onClick={stopRecording}>
                      <Square size={16} /> {copy.labStop || 'Stop'}
                    </button>
                  )}
                </div>
              </div>

              {audioUrl && (
                <div style={{ marginBottom: 16 }}>
                  <div className="label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Volume2 size={15} /> Playback Your Recording
                  </div>
                  <audio controls src={audioUrl} style={{ width: '100%' }} />
                </div>
              )}

              <label className="label">Optional Self-Transcript / Reflection Notes (for WPM & filler check)</label>
              <textarea
                className="input"
                rows={4}
                value={spokenNotes}
                onChange={(e) => {
                  const val = e.target.value;
                  latestNotesRef.current = val;
                  finalTranscriptRef.current = val;
                  setSpokenNotes(val);
                }}
                placeholder="Speak aloud or type/paste your transcript here to check WPM and filler words (um, uh, like, actually)..."
              />
              {speechNotice && (
                <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--amber-hover)', fontWeight: 600 }}>
                  {speechNotice}
                </p>
              )}
            </div>

            <div className="pl-metrics-navy">
              <div>
                <h4 className="pl-metrics-heading">{copy.labMetricsTitle || 'Live Fluency Metrics'}</h4>
                <div className="pl-metrics-grid">
                  <div className="pl-metric-box">
                    <div className="pl-metric-val">{elapsedSec}s</div>
                    <div className="pl-metric-lbl">{copy.labDuration || 'Duration'}</div>
                  </div>
                  <div className="pl-metric-box">
                    <div className="pl-metric-val">{estimatedWpm}</div>
                    <div className="pl-metric-lbl">{copy.labEstWpm || 'Est. WPM'}</div>
                  </div>
                  <div className="pl-metric-box">
                    <div
                      className="pl-metric-val"
                      style={{ color: fillerCount > 2 ? '#FB7185' : fillerCount > 0 ? '#FBBF24' : '#34D399' }}
                    >
                      {fillerCount}
                    </div>
                    <div className="pl-metric-lbl">{copy.labFillerWords || 'Fillers'}</div>
                  </div>
                </div>
                {fillerAnalysis.breakdown.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {fillerAnalysis.breakdown.map((item) => (
                      <span key={item.word} className="badge badge-amber" style={{ fontSize: '0.75rem' }}>
                        {item.word}: {item.count}
                      </span>
                    ))}
                  </div>
                )}
                <p className="pl-metrics-tip">
                  Tip: Aim for <strong>115–145 WPM</strong> with deliberate 1-second pauses instead of saying “um” or “actually”.
                </p>
              </div>

              <div style={{ marginTop: 18 }}>
                {speakStatus && (
                  <div style={{ marginBottom: 10, fontSize: '0.85rem', fontWeight: 600, color: '#FDE68A' }}>
                    {speakStatus}
                  </div>
                )}
                <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={handleSaveSpeaking}>
                  <Save size={16} /> Save Practice Log to Portal
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'writing' && (
          <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 28 }}>
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {WRITING_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    className={`filter-pill ${writingPrompt === tpl.prompt ? 'active' : ''}`}
                    onClick={() => {
                      setWritingPrompt(tpl.prompt);
                      setWritingText(tpl.starter);
                      setWriteStatus('');
                    }}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
              <div className="label">Prompt: {writingPrompt}</div>
              <textarea
                className="input"
                rows={9}
                value={writingText}
                onChange={(e) => setWritingText(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: 'var(--cream)', borderRadius: 14, padding: 20, border: '1px solid var(--border)' }}>
              <div>
                <h4 style={{ margin: '0 0 14px' }}>Tone, Clarity & Grammar Diagnostics</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                  <div className="card" style={{ padding: 14 }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Clarity Score</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald)' }}>{clarityScore}/100</div>
                  </div>
                  <div className="card" style={{ padding: 14 }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Detected Tone</div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>{detectedTone}</div>
                  </div>
                </div>
                <ul style={{ paddingLeft: 18, margin: 0, fontSize: '0.88rem', color: 'var(--slate)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <li>Word count: <strong>{words.length}</strong> words across <strong>{sentences.length}</strong> sentences</li>
                  <li>Average sentence length: <strong>{avgSentenceLen}</strong> words (ideal: 12–18)</li>
                  <li>Weak modifiers found (“very/really/just”): <strong>{fillerWriteMatches.length}</strong></li>
                  <li>Passive voice constructions: <strong>{passiveMatches.length}</strong></li>
                </ul>
              </div>

              <div style={{ marginTop: 18 }}>
                {writeStatus && (
                  <div style={{ marginBottom: 10, fontSize: '0.85rem', fontWeight: 600, color: 'var(--emerald)' }}>
                    {writeStatus}
                  </div>
                )}
                <button type="button" className="btn btn-navy" style={{ width: '100%' }} onClick={handleSaveWriting}>
                  <Save size={16} /> Save Writing Draft to Portal
                </button>
              </div>
            </div>
          </div>
        )}

        {isFlipCardTab && (
          <div>
            {!standalone ? (
              /* Home Page Compact Preview: Show ONLY 1 Flip Card + View More Button */
              <div style={{ maxWidth: 460, margin: '0 auto' }}>
                {sortedVocabList.slice(0, 1).map((v) => {
                  const isFlipped = Boolean(flipped[v.word]);
                  const isMastered = masteredWords.includes(v.word);
                  return (
                    <div
                      key={v.word}
                      className={`flip-card ${isFlipped ? 'flipped' : ''}`}
                      onClick={() => setFlipped((prev) => ({ ...prev, [v.word]: !prev[v.word] }))}
                    >
                      <div className="flip-card-inner">
                        <div className="flip-card-front">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                              <span className="badge badge-navy">{v.pos}</span>
                              {v.category && <span className="badge badge-amber">{v.category}</span>}
                            </div>
                            {isMastered && (
                              <span className="badge badge-emerald">
                                <CheckCircle2 size={12} /> Mastered
                              </span>
                            )}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <h3 style={{ margin: '0 0 4px', fontSize: '1.5rem' }}>{v.word}</h3>
                              <button
                                type="button"
                                className={`btn btn-sm ${speakingCardWord === v.word ? 'btn-primary' : 'btn-outline'}`}
                                style={{ padding: '5px 10px', fontSize: '0.76rem', flexShrink: 0 }}
                                aria-label={`Listen to ${v.word}`}
                                onClick={(e) => handleSpeakCard(v, e)}
                              >
                                <Volume2 size={14} /> {speakingCardWord === v.word ? 'Stop' : 'Listen'}
                              </button>
                            </div>
                            <div style={{ color: 'var(--amber-hover)', fontWeight: 600, fontSize: '0.88rem' }}>{v.phonetic}</div>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>Tap card to reveal English &amp; Hindi meaning →</div>
                        </div>

                        <div className="flip-card-back">
                          <div>
                            <div style={{ fontSize: '0.82rem', color: '#FDE68A', fontWeight: 700, marginBottom: 6 }}>
                              {v.word} {v.phonetic ? `(${v.phonetic})` : ''}
                            </div>
                            <p style={{ margin: '0 0 6px', fontSize: '0.87rem', lineHeight: 1.45 }}>{v.meaning}</p>
                            {v.meaning_hi && (
                              <p style={{ margin: '0 0 8px', fontSize: '0.86rem', color: '#FCD34D', fontWeight: 700, lineHeight: 1.45 }}>
                                {v.meaning_hi}
                              </p>
                            )}
                            {v.example && (
                              <p style={{ margin: '0 0 4px', fontSize: '0.8rem', color: '#CBD5E1', fontStyle: 'italic', lineHeight: 1.4 }}>
                                “{v.example}”
                              </p>
                            )}
                            {v.example_hi && (
                              <p style={{ margin: 0, fontSize: '0.8rem', color: '#E2E8F0', lineHeight: 1.4 }}>
                                {v.example_hi}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            className={`btn btn-sm ${isMastered ? 'btn-primary' : 'btn-outline'}`}
                            onClick={(e) => handleMasterToggle(v.word, e)}
                          >
                            <CheckCircle2 size={14} /> {isMastered ? 'Mastered' : 'Mark as Mastered'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div style={{ textAlign: 'center', marginTop: 18 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      if (onOpenVocabPage) {
                        onOpenVocabPage(tab);
                      } else {
                        window.location.href = `/practice?tab=${tab}`;
                      }
                    }}
                  >
                    <span>View More {cardTabMeta.plural} ({sortedVocabList.length})</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <span style={{ color: 'var(--slate)', fontSize: '0.92rem' }}>
                Click any card to flip for English &amp; Hindi meaning. Mastered:{' '}
                <strong>
                  {activeVocabList.filter((item) => masteredWords.includes(item.word)).length}/{activeVocabList.length}
                </strong>
              </span>
              <input
                type="search"
                className="input"
                style={{ maxWidth: 360, width: '100%' }}
                placeholder={cardTabMeta.searchPlaceholder}
                value={vocabSearch}
                onChange={(e) => {
                  setVocabSearch(e.target.value);
                  setVocabPage(1);
                }}
              />
            </div>

            {/* Vocabulary Category Filter Pills */}
            {vocabCategories.length > 0 && (
              <div className="filter-pills" role="group" aria-label="Filter vocabulary by category" style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className={`filter-pill ${vocabCategory === 'All' ? 'active' : ''}`}
                  onClick={() => {
                    setVocabCategory('All');
                    setVocabLetter('All');
                    setVocabPage(1);
                  }}
                >
                  All Categories ({sortedVocabList.length})
                </button>
                {vocabCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${vocabCategory === cat ? 'active' : ''}`}
                    onClick={() => {
                      setVocabCategory(cat);
                      setVocabLetter('All');
                      setVocabPage(1);
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* A–Z Alphabet Filter Bar */}
            <div
              role="group"
              aria-label="Filter vocabulary alphabetically"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
                marginBottom: 18
              }}
            >
              <button
                type="button"
                className={`filter-pill ${vocabLetter === 'All' ? 'active' : ''}`}
                style={{ padding: '4px 11px', fontSize: '0.78rem' }}
                onClick={() => {
                  setVocabLetter('All');
                  setVocabPage(1);
                }}
              >
                All ({sortedVocabList.length})
              </button>
              {ALPHABET.map((letter) => {
                const hasWords = availableLetters.has(letter);
                const isActive = vocabLetter === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={!hasWords}
                    className={`filter-pill ${isActive ? 'active' : ''}`}
                    style={{
                      padding: '4px 9px',
                      minWidth: 32,
                      fontSize: '0.78rem',
                      opacity: hasWords ? 1 : 0.35,
                      cursor: hasWords ? 'pointer' : 'not-allowed'
                    }}
                    onClick={() => {
                      setVocabLetter(letter);
                      setVocabPage(1);
                    }}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>

            {paginatedVocab.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', color: 'var(--slate)' }}>
                No {cardTabMeta.plural.toLowerCase()} match {vocabLetter !== 'All' ? `letter "${vocabLetter}"` : ''}
                {vocabLetter !== 'All' && vocabSearch ? ' and ' : ''}
                {vocabSearch ? `“${vocabSearch}”` : ''}.
              </div>
            ) : (
              <div className="vocab-grid">
                {paginatedVocab.map((v) => {
                const isFlipped = Boolean(flipped[v.word]);
                const isMastered = masteredWords.includes(v.word);
                return (
                  <div
                    key={v.word}
                    className={`flip-card ${isFlipped ? 'flipped' : ''}`}
                    onClick={() => setFlipped((prev) => ({ ...prev, [v.word]: !prev[v.word] }))}
                  >
                    <div className="flip-card-inner">
                      <div className="flip-card-front">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            <span className="badge badge-navy">{v.pos}</span>
                            {v.category && <span className="badge badge-amber">{v.category}</span>}
                          </div>
                          {isMastered && (
                            <span className="badge badge-emerald">
                              <CheckCircle2 size={12} /> Mastered
                            </span>
                          )}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <h3 style={{ margin: '0 0 4px', fontSize: '1.48rem' }}>{v.word}</h3>
                            <button
                              type="button"
                              className={`btn btn-sm ${speakingCardWord === v.word ? 'btn-primary' : 'btn-outline'}`}
                              style={{ padding: '5px 10px', fontSize: '0.76rem', flexShrink: 0 }}
                              aria-label={`Listen to ${v.word}`}
                              onClick={(e) => handleSpeakCard(v, e)}
                            >
                              <Volume2 size={14} /> {speakingCardWord === v.word ? 'Stop' : 'Listen'}
                            </button>
                          </div>
                          <div style={{ color: 'var(--amber-hover)', fontWeight: 600, fontSize: '0.88rem' }}>{v.phonetic}</div>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>Tap card to reveal English &amp; Hindi meaning →</div>
                      </div>

                      <div className="flip-card-back">
                        <div>
                          <div style={{ fontSize: '0.82rem', color: '#FDE68A', fontWeight: 700, marginBottom: 6 }}>
                            {v.word} {v.phonetic ? `(${v.phonetic})` : ''}
                          </div>
                          <p style={{ margin: '0 0 6px', fontSize: '0.86rem', lineHeight: 1.45 }}>{v.meaning}</p>
                          {v.meaning_hi && (
                            <p style={{ margin: '0 0 8px', fontSize: '0.85rem', color: '#FCD34D', fontWeight: 700, lineHeight: 1.45 }}>
                              {v.meaning_hi}
                            </p>
                          )}
                          {v.example && (
                            <p style={{ margin: '0 0 4px', fontSize: '0.79rem', color: '#CBD5E1', fontStyle: 'italic', lineHeight: 1.4 }}>
                              “{v.example}”
                            </p>
                          )}
                          {v.example_hi && (
                            <p style={{ margin: 0, fontSize: '0.79rem', color: '#E2E8F0', lineHeight: 1.4 }}>
                              {v.example_hi}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          className={`btn btn-sm ${isMastered ? 'btn-primary' : 'btn-outline'}`}
                          onClick={(e) => handleMasterToggle(v.word, e)}
                        >
                          <CheckCircle2 size={14} /> {isMastered ? 'Mastered' : 'Mark as Mastered'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            )}

            {totalVocabPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 22, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safeVocabPage <= 1}
                  onClick={() => setVocabPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                {Array.from({ length: totalVocabPages }, (_, idx) => idx + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`btn btn-sm ${safeVocabPage === num ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setVocabPage(num)}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safeVocabPage >= totalVocabPages}
                  onClick={() => setVocabPage((p) => Math.min(totalVocabPages, p + 1))}
                >
                  Next
                </button>
              </div>
            )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
