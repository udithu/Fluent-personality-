import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Volume2 } from 'lucide-react';

const FALLBACK_WORDS = [
  {
    word: 'Articulate',
    pos: 'adjective',
    meaning: 'Able to express thoughts and ideas clearly and effectively in speech.',
    example: 'She was remarkably articulate during her panel interview.'
  },
  {
    word: 'Eloquent',
    pos: 'adjective',
    meaning: 'Fluent, persuasive, and graceful in speaking or writing.',
    example: 'His eloquent closing remarks won over the entire audience.'
  },
  {
    word: 'Resilient',
    pos: 'adjective',
    meaning: 'Able to recover quickly from difficulties and keep moving forward.',
    example: 'Consistent daily practice builds a resilient, confident speaker.'
  },
  {
    word: 'Concise',
    pos: 'adjective',
    meaning: 'Giving a lot of information clearly in a few well-chosen words.',
    example: 'Keep your project updates concise so everyone stays aligned.'
  },
  {
    word: 'Poised',
    pos: 'adjective',
    meaning: 'Having a composed, self-assured, and dignified manner under pressure.',
    example: 'Even when asked a tough question, Rahul stayed calm and poised.'
  }
];

function getDailyWord(vocabulary) {
  const list = Array.isArray(vocabulary) && vocabulary.length > 0 ? vocabulary : FALLBACK_WORDS;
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

  if (!todayWord || !todayWord.word) return null;

  const speakWord = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(`${todayWord.word}. ${todayWord.example || ''}`);
      utter.lang = 'en-IN';
      utter.rate = 0.92;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
    }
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
              <span className="wotd-date">
                <Calendar size={12} /> {todayLabel}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
              <h3 className="wotd-word">{todayWord.word}</h3>
              {todayWord.pos && <span className="wotd-pos">{todayWord.pos}</span>}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={speakWord}
                aria-label={`Pronounce ${todayWord.word}`}
                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
              >
                <Volume2 size={14} /> {speaking ? 'Speaking...' : lang === 'hi' ? 'Sunein' : 'Listen'}
              </button>
            </div>

            <p className="wotd-meaning">{todayWord.meaning}</p>
            {todayWord.example && (
              <p className="wotd-example">
                &ldquo;{todayWord.example}&rdquo;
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
