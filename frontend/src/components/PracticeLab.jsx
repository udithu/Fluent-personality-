import React, { useEffect, useRef, useState } from 'react';
import { BookMarked, CheckCircle2, Mic, PenTool, RefreshCw, Save, Square, Volume2 } from 'lucide-react';
import { api } from '../api';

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
    example: 'Resilient speakers treat small mistakes as feedback rather than failure.'
  }
];

const MULTI_WORD_FILLERS = [
  'at the end of the day',
  'you know',
  'i mean',
  'kind of',
  'sort of'
];

const SINGLE_WORD_FILLERS = [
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

function analyzeFillerWords(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { total: 0, breakdown: [] };

  const counts = {};
  let remaining = text.toLowerCase();

  for (const phrase of MULTI_WORD_FILLERS) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![a-z0-9-])${escaped}(?![a-z0-9-])`, 'gi');
    remaining = remaining.replace(re, (m) => {
      const key = m.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
      return ' ';
    });
  }

  const singleRe = new RegExp(
    `(?<![a-z0-9-])(${SINGLE_WORD_FILLERS.join('|')})(?![a-z0-9-])`,
    'gi'
  );
  const singleMatches = remaining.match(singleRe) || [];
  for (const m of singleMatches) {
    const key = m.toLowerCase();
    counts[key] = (counts[key] || 0) + 1;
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
  masteredWords = [],
  onMasteredChange,
  onRequireAuth,
  onLogSaved,
  standalone = false
}) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const [tab, setTab] = useState('speaking');
  const activeTopics =
    Array.isArray(speakingTopics) && speakingTopics.length > 0
      ? speakingTopics.map((t) => t.topic)
      : SPEAKING_PROMPTS;
  const activeVocabList = Array.isArray(vocabCards) && vocabCards.length > 0 ? vocabCards : VOCAB_CARDS;

  // Speaking state
  const [promptIdx, setPromptIdx] = useState(0);
  const [recording, setRecording] = useState(false);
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

  // Vocab state (search + 10 items per page)
  const [flipped, setFlipped] = useState({});
  const [vocabSearch, setVocabSearch] = useState('');
  const [vocabPage, setVocabPage] = useState(1);
  const VOCAB_PER_PAGE = 10;

  const filteredVocab = activeVocabList.filter((v) => {
    const q = vocabSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(v.word || '').toLowerCase().includes(q) ||
      String(v.pos || '').toLowerCase().includes(q) ||
      String(v.meaning || '').toLowerCase().includes(q) ||
      String(v.example || '').toLowerCase().includes(q)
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
      setSpeechNotice('Live transcript unavailable on this browser—type or paste your transcript below to check filler words.');
      return;
    }
    setSpeechNotice('');
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN';
      finalTranscriptRef.current = latestNotesRef.current.trim();
      rec.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          if (res.isFinal) {
            finalChunk += res[0].transcript + ' ';
          } else {
            interimChunk += res[0].transcript + ' ';
          }
        }
        if (finalChunk.trim()) {
          finalTranscriptRef.current = [finalTranscriptRef.current.trim(), finalChunk.trim()]
            .filter(Boolean)
            .join(' ');
        }
        const combined = [finalTranscriptRef.current.trim(), interimChunk.trim()]
          .filter(Boolean)
          .join(' ');
        latestNotesRef.current = combined;
        setSpokenNotes(combined);
      };
      rec.onerror = (event) => {
        if (event?.error && event.error !== 'no-speech' && event.error !== 'aborted') {
          setSpeechNotice('Live transcript unavailable on this browser—type or paste your transcript below to check filler words.');
        }
      };
      rec.onend = () => {
        if (recordingRef.current && recognitionRef.current === rec) {
          finalTranscriptRef.current = latestNotesRef.current.trim();
          try {
            rec.start();
          } catch {
            // ignore restart error
          }
        }
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setSpeechNotice('Live transcript unavailable on this browser—type or paste your transcript below to check filler words.');
    }
  };

  const startRecording = async () => {
    setSpeakStatus('');
    setSpeechNotice('');
    setAudioUrl('');
    setAudioData('');
    setElapsedSec(0);
    setSecondsLeft(60);
    recordingRef.current = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
      setRecording(true);
      startSpeechRecognition();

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
    } catch (err) {
      setSpeakStatus('Microphone access denied or unavailable. You can still run the 60s timer & log your reflection below.');
      setRecording(true);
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
  const fillerAnalysis = analyzeFillerWords(spokenNotes);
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
    } catch (err) {
      setWriteStatus(err.message);
    }
  };

  const handleMasterToggle = async (word, e) => {
    e.stopPropagation();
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
    <section className="section" id="lab">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Daily Skill Gym</div>
            <HeadingTag className="section-title">{copy.labTitle}</HeadingTag>
            <p className="section-desc">{copy.labDesc}</p>
          </div>
        </div>

        <div className="tabs-bar" role="tablist">
          <button type="button" className={`tab-btn ${tab === 'speaking' ? 'active' : ''}`} onClick={() => setTab('speaking')}>
            <Mic size={17} /> Speaking Practice
          </button>
          <button type="button" className={`tab-btn ${tab === 'writing' ? 'active' : ''}`} onClick={() => setTab('writing')}>
            <PenTool size={17} /> Writing Studio
          </button>
          <button type="button" className={`tab-btn ${tab === 'vocab' ? 'active' : ''}`} onClick={() => setTab('vocab')}>
            <BookMarked size={17} /> Vocabulary Flip Cards
          </button>
        </div>

        {tab === 'speaking' && (
          <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 28 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <span className="badge badge-amber">60-Second Fluency Drill</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setPromptIdx((i) => (i + 1) % activeTopics.length)}
                >
                  <RefreshCw size={14} /> New Topic
                </button>
              </div>
              <h3 style={{ margin: '0 0 14px', fontSize: '1.35rem' }}>{currentPromptText}</h3>

              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 18, padding: 16, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.1rem', fontWeight: 800, color: secondsLeft <= 10 ? 'var(--rose)' : 'var(--navy)', minWidth: 92, flexShrink: 0 }}>
                  00:{String(secondsLeft).padStart(2, '0')}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: '1 1 180px' }}>
                  {!recording ? (
                    <button type="button" className="btn btn-primary" onClick={startRecording}>
                      <Mic size={16} /> Start Speaking
                    </button>
                  ) : (
                    <button type="button" className="btn" style={{ background: 'var(--rose)', color: '#fff' }} onClick={stopRecording}>
                      <Square size={16} /> Stop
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

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: 'var(--cream)', borderRadius: 14, padding: 20, border: '1px solid var(--border)' }}>
              <div>
                <h4 style={{ margin: '0 0 14px' }}>Live Fluency Metrics</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
                  <div className="card" style={{ padding: 14, textAlign: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{elapsedSec}s</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Duration</div>
                  </div>
                  <div className="card" style={{ padding: 14, textAlign: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{estimatedWpm}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Est. WPM</div>
                  </div>
                  <div className="card" style={{ padding: 14, textAlign: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: fillerCount > 2 ? 'var(--rose)' : fillerCount > 0 ? 'var(--amber-hover)' : 'var(--emerald)' }}>
                      {fillerCount}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Filler Words</div>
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
                <p style={{ fontSize: '0.88rem', color: 'var(--slate)', margin: 0 }}>
                  Tip: Aim for <strong>115–145 WPM</strong> with deliberate 1-second pauses instead of saying “um” or “actually”.
                </p>
              </div>

              <div style={{ marginTop: 18 }}>
                {speakStatus && (
                  <div style={{ marginBottom: 10, fontSize: '0.85rem', fontWeight: 600, color: 'var(--navy)' }}>
                    {speakStatus}
                  </div>
                )}
                <button type="button" className="btn btn-navy" style={{ width: '100%' }} onClick={handleSaveSpeaking}>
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

        {tab === 'vocab' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <span style={{ color: 'var(--slate)', fontSize: '0.92rem' }}>
                Click any card to flip for meaning & example. Mastered: <strong>{masteredWords.length}/{activeVocabList.length}</strong>
              </span>
              <input
                type="search"
                className="input"
                style={{ maxWidth: 300 }}
                placeholder="Search vocabulary (word, meaning, example)..."
                value={vocabSearch}
                onChange={(e) => {
                  setVocabSearch(e.target.value);
                  setVocabPage(1);
                }}
              />
            </div>

            {paginatedVocab.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', color: 'var(--slate)' }}>
                No vocabulary words match “{vocabSearch}”.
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
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="badge badge-navy">{v.pos}</span>
                          {isMastered && (
                            <span className="badge badge-emerald">
                              <CheckCircle2 size={12} /> Mastered
                            </span>
                          )}
                        </div>
                        <div>
                          <h3 style={{ margin: '0 0 4px', fontSize: '1.6rem' }}>{v.word}</h3>
                          <div style={{ color: 'var(--amber-hover)', fontWeight: 600, fontSize: '0.9rem' }}>{v.phonetic}</div>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>Tap card to reveal meaning →</div>
                      </div>

                      <div className="flip-card-back">
                        <div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--amber)', fontWeight: 700, marginBottom: 6 }}>
                            {v.word} ({v.phonetic})
                          </div>
                          <p style={{ margin: '0 0 10px', fontSize: '0.9rem' }}>{v.meaning}</p>
                          <p style={{ margin: 0, fontSize: '0.82rem', color: '#CBD5E1', fontStyle: 'italic' }}>
                            “{v.example}”
                          </p>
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
          </div>
        )}
      </div>
    </section>
  );
}
