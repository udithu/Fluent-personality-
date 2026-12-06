import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Pause, Share2, Volume2 } from 'lucide-react';

const FALLBACK_WORDS = [
  {
    word: 'Articulate',
    pos: 'adjective',
    category: 'Personality & Communication',
    meaning: 'Able to express thoughts and ideas clearly and effectively in speech.',
    meaning_hi: 'स्पष्ट और प्रभावी ढंग से अपने विचार बोलकर व्यक्त करने में सक्षम।',
    example: 'She was remarkably articulate during her panel interview.',
    example_hi: 'पैनल इंटरव्यू के दौरान उन्होंने अपने विचार बेहद स्पष्ट और प्रभावी ढंग से रखे।'
  },
  {
    word: 'Eloquent',
    pos: 'adjective',
    category: 'Personality & Communication',
    meaning: 'Fluent, persuasive, and graceful in speaking or writing.',
    meaning_hi: 'धाराप्रवाह, प्रभावशाली और सुंदर ढंग से बोलने या लिखने वाला।',
    example: 'His eloquent closing remarks won over the entire audience.',
    example_hi: 'उनके प्रभावशाली समापन शब्दों ने पूरे दर्शक वर्ग का दिल जीत लिया।'
  },
  {
    word: 'Resilient',
    pos: 'adjective',
    category: 'Personality & Communication',
    meaning: 'Able to recover quickly from difficulties and keep moving forward.',
    meaning_hi: 'कठिनाइयों से जल्दी उबरकर आगे बढ़ने की क्षमता रखने वाला।',
    example: 'Consistent daily practice builds a resilient, confident speaker.',
    example_hi: 'नियमित दैनिक अभ्यास एक मजबूत और आत्मविश्वासी वक्ता बनाता है।'
  },
  {
    word: 'Concise',
    pos: 'adjective',
    category: 'Interview & Corporate',
    meaning: 'Giving a lot of information clearly in a few well-chosen words.',
    meaning_hi: 'कम लेकिन सटीक शब्दों में स्पष्ट और पूरी जानकारी देने वाला।',
    example: 'Keep your project updates concise so everyone stays aligned.',
    example_hi: 'अपने प्रोजेक्ट अपडेट संक्षिप्त और स्पष्ट रखें ताकि सभी आसानी से समझ सकें।'
  },
  {
    word: 'Poised',
    pos: 'adjective',
    category: 'Personality & Communication',
    meaning: 'Having a composed, self-assured, and dignified manner under pressure.',
    meaning_hi: 'दबाव की स्थिति में भी शांत, संतुलित और आत्मविश्वासी बने रहना।',
    example: 'Even when asked a tough question, Rahul stayed calm and poised.',
    example_hi: 'कठिन सवाल पूछे जाने पर भी राहुल शांत और आत्मविश्वासी बना रहा।'
  }
];

function getDailyWord(vocabulary) {
  const onlyVocab = Array.isArray(vocabulary)
    ? vocabulary.filter((item) => !item?.card_type || item.card_type === 'vocabulary')
    : [];
  const list = onlyVocab.length > 0 ? onlyVocab : FALLBACK_WORDS;
  const now = new Date();
  const daySeed = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const idx = ((daySeed % list.length) + list.length) % list.length;
  return list[idx];
}

export default function WordOfTheDayCard({ vocabulary = [], lang = 'en', onExploreVocab }) {
  const [speaking, setSpeaking] = useState(false);

  const todayWord = useMemo(() => getDailyWord(vocabulary), [vocabulary]);
  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }),
    []
  );

  // Stop speech cleanly if component unmounts or user navigates away
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  if (!todayWord || !todayWord.word) return null;

  const toggleSpeakWord = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (speaking || window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(`${todayWord.word}. ${todayWord.example || ''}`);
      utter.lang = 'en-IN';
      utter.rate = 0.92;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
    }
  };

  const handleShareWhatsApp = () => {
    const lines = [
      `✨ *Word of the Day (${todayLabel})*`,
      ``,
      `*${todayWord.word}*${todayWord.pos ? ` _(${todayWord.pos})_` : ''}`,
      todayWord.meaning ? `📖 ${todayWord.meaning}` : '',
      todayWord.meaning_hi ? `🇮🇳 हिंदी: ${todayWord.meaning_hi}` : '',
      todayWord.example ? `💬 "${todayWord.example}"` : '',
      todayWord.example_hi ? `➡️ "${todayWord.example_hi}"` : '',
      ``,
      `Learn 240+ English & Hindi words free:`,
      `https://fluentpersonality.com/practice?tab=vocab`
    ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));
    const url = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <section style={{ padding: '14px 0' }} aria-label="Word of the Day">
      <div className="container">
        <div className="wotd-card">
          <div className="wotd-left">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <BookOpen size={12} /> {lang === 'hi' ? 'Aaj Ka Word' : 'Word of the Day'}
              </span>
              {todayWord.category && (
                <span className="wotd-category">{todayWord.category}</span>
              )}
              <span className="wotd-date">
                <Calendar size={12} /> {todayLabel}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
              <h3 className="wotd-word">{todayWord.word}</h3>
              {todayWord.pos && <span className="wotd-pos">{todayWord.pos}</span>}
              <button
                type="button"
                className={`btn btn-sm ${speaking ? 'btn-primary' : 'btn-outline'}`}
                onClick={toggleSpeakWord}
                aria-label={speaking ? `Pause ${todayWord.word}` : `Pronounce ${todayWord.word}`}
                style={{ padding: '5px 11px', fontSize: '0.78rem' }}
              >
                {speaking ? (
                  <>
                    <Pause size={14} /> {lang === 'hi' ? 'Rokein' : 'Pause'}
                  </>
                ) : (
                  <>
                    <Volume2 size={14} /> {lang === 'hi' ? 'Sunein' : 'Listen'}
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={handleShareWhatsApp}
                aria-label={`Share ${todayWord.word} on WhatsApp`}
                style={{
                  padding: '5px 11px',
                  fontSize: '0.78rem',
                  color: '#15803D',
                  borderColor: 'rgba(22, 163, 74, 0.35)'
                }}
              >
                <Share2 size={13} /> {lang === 'hi' ? 'WhatsApp Share' : 'Share'}
              </button>
            </div>

            {todayWord.meaning && <p className="wotd-meaning">{todayWord.meaning}</p>}
            {todayWord.meaning_hi && (
              <p className="wotd-meaning-hi">
                <span className="wotd-hi-tag">हिंदी</span> {todayWord.meaning_hi}
              </p>
            )}
            {todayWord.example && (
              <p className="wotd-example">
                &ldquo;{todayWord.example}&rdquo;
              </p>
            )}
            {todayWord.example_hi && (
              <p className="wotd-example-hi">
                &ldquo;{todayWord.example_hi}&rdquo;
              </p>
            )}
          </div>

          <div className="wotd-right">
            <button
              type="button"
              className="btn btn-navy btn-sm"
              onClick={onExploreVocab}
              style={{ whiteSpace: 'nowrap' }}
            >
              <span>{lang === 'hi' ? 'Poori A–Z Vocabulary Dekhein' : 'Explore A–Z Vocabulary'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
