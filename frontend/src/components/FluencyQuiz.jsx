import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Download, RotateCcw, Share2, ShoppingCart, Sparkles } from 'lucide-react';
import { api } from '../api';

function downloadFluencyScoreCard(result) {
  if (!result || typeof document === 'undefined') return;
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background navy gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#0B2545');
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle amber glow
  const glow = ctx.createRadialGradient(860, 180, 30, 860, 180, 420);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Outer gold border frame
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  // Top badge
  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FLUENT PERSONALITY  ·  ENGLISH FLUENCY DIAGNOSTIC', size / 2, 130);

  // Headline
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('My English Fluency Score', size / 2, 225);

  // Score Circle
  const cx = size / 2;
  const cy = 470;
  const r = 165;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.stroke();

  const scorePct = Math.max(0, Math.min(100, Number(result.score || 0)));
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * scorePct) / 100);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Score number
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 108px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${scorePct}`, cx, cy + 20);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('OUT OF 100', cx, cy + 72);

  // Level Title
  ctx.fillStyle = '#FCD34D';
  ctx.font = '800 52px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(result.level || 'Confident Communicator'), size / 2, 725);

  // Subtitle / Recommendation
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 28px "Segoe UI", Arial, sans-serif';
  const recTitle = result.recommendedCourse?.title
    ? `Recommended Track: ${result.recommendedCourse.title}`
    : 'Think Better, Speak Better, Become Better.';
  ctx.fillText(recTitle.slice(0, 56), size / 2, 795);

  // Divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, 885);
  ctx.lineTo(size - 140, 885);
  ctx.stroke();

  // Footer CTA
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Check your English Fluency Level Free:', size / 2, 945);
  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('https://fluentpersonality.com/quiz', size / 2, 992);

  const link = document.createElement('a');
  link.download = `fluent-personality-score-${scorePct}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

const QUESTIONS = [
  {
    id: 'q1',
    question: 'When asked an unexpected question in English during a meeting or interview, what happens?',
    options: [
      { label: 'I freeze or translate word-by-word from my native language', score: 1 },
      { label: 'I know the answer but hesitate and use many filler words', score: 2 },
      { label: 'I can answer, though my sentences feel slightly unstructured', score: 3 },
      { label: 'I respond smoothly and concisely under pressure', score: 4 }
    ]
  },
  {
    id: 'q2',
    question: 'How confident are you writing professional emails, Slack updates, or proposals?',
    options: [
      { label: 'I frequently worry about grammar, tenses, and tone', score: 1 },
      { label: 'I rely heavily on rewriting tools and take too long', score: 2 },
      { label: 'I write decently but want executive polish & brevity', score: 3 },
      { label: 'I write crisp, persuasive emails effortlessly', score: 4 }
    ]
  },
  {
    id: 'q3',
    question: 'How would you rate your body language, eye contact, and stage/camera presence?',
    options: [
      { label: 'I feel nervous and avoid speaking up in groups', score: 1 },
      { label: 'I participate occasionally but lack vocal authority', score: 2 },
      { label: 'Comfortable 1-on-1, but want stronger stage & GD presence', score: 3 },
      { label: 'Confident in front of audiences and senior leaders', score: 4 }
    ]
  },
  {
    id: 'q4',
    question: 'What is your #1 communication goal over the next 60 days?',
    isGoal: true,
    options: [
      { label: 'Speak English fluently without hesitation', score: 2, goal: 'speaking' },
      { label: 'Master professional writing & grammar precision', score: 2, goal: 'writing' },
      { label: 'Build charisma, interview skills & public speaking', score: 3, goal: 'personality' },
      { label: 'Complete 360° transformation (Speaking + Writing + Personality)', score: 3, goal: 'all' }
    ]
  }
];

export default function FluencyQuiz({ copy, questions = [], onAddToCart, standalone = false }) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const activeQuestions = Array.isArray(questions) && questions.length > 0 ? questions : QUESTIONS;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [goal, setGoal] = useState('all');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const safeStep = Math.min(step, Math.max(0, activeQuestions.length - 1));
  const currentQ = activeQuestions[safeStep] || QUESTIONS[0];

  const handleSelect = async (opt) => {
    const qKey = currentQ.id || `q-${safeStep}`;
    const nextAnswers = { ...answers, [qKey]: opt.score };
    setAnswers(nextAnswers);
    const nextGoal = opt.goal || goal;
    if (opt.goal) setGoal(opt.goal);

    if (safeStep < activeQuestions.length - 1) {
      setStep(safeStep + 1);
    } else {
      setLoading(true);
      setSubmitError('');
      try {
        const res = await api.submitQuiz(nextAnswers, nextGoal);
        setResult(res);
      } catch (err) {
        setSubmitError(err.message || 'Could not evaluate quiz. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  const resetQuiz = () => {
    setStep(0);
    setAnswers({});
    setResult(null);
    setSubmitError('');
  };

  return (
    <section className="section" id="quiz" style={{ background: 'var(--surface-alt)', borderTop: '1px solid var(--border)' }}>
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">{copy.quizEyebrow || 'Personalized Assessment'}</div>
            <HeadingTag className="section-title">{copy.quizTitle}</HeadingTag>
            <p className="section-desc">{copy.quizDesc}</p>
          </div>
        </div>

        <div className="card" style={{ maxWidth: 820, margin: '0 auto', background: 'var(--cream)' }}>
          {!result ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span className="badge badge-navy">
                  {copy.questionLabel || 'Question'} {safeStep + 1} {copy.ofLabel || 'of'} {activeQuestions.length}
                </span>
                <span style={{ fontSize: '0.84rem', color: 'var(--slate)', fontWeight: 700 }}>
                  {Math.round(((safeStep + 1) / activeQuestions.length) * 100)}% {copy.completeLabel || 'Complete'}
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--border)', borderRadius: 999, marginBottom: 22, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${((safeStep + 1) / activeQuestions.length) * 100}%`,
                    height: '100%',
                    background: 'var(--amber)',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>

              <h3 style={{ margin: '0 0 18px', fontSize: '1.35rem' }}>{currentQ.question}</h3>
              {submitError && (
                <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 700, marginBottom: 12 }}>
                  {submitError}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {currentQ.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={loading}
                    onClick={() => handleSelect(opt)}
                    className="btn btn-outline"
                    style={{
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      textAlign: 'left',
                      whiteSpace: 'normal'
                    }}
                  >
                    <span>{opt.label}</span>
                    <ArrowRight size={16} style={{ flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
                <div>
                  <span className="badge badge-emerald" style={{ marginBottom: 8 }}>
                    <CheckCircle2 size={13} /> Diagnostic Complete
                  </span>
                  <h3 style={{ margin: 0, fontSize: '1.6rem' }}>
                    Your Level: <span style={{ color: 'var(--amber-hover)' }}>{result.level}</span> ({result.score}/100)
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `I just took the English Fluency Diagnostic on Fluent Personality!\nMy Level: ${result.level} (${result.score}/100)\nCheck your English fluency level free: https://fluentpersonality.com/quiz`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                    style={{ background: '#16A34A', color: '#fff', borderColor: '#16A34A' }}
                  >
                    <Share2 size={14} /> Share on WhatsApp
                  </a>
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => downloadFluencyScoreCard(result)}
                  >
                    <Download size={14} /> Download Score Card
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={resetQuiz}>
                    <RotateCcw size={14} /> Retake Quiz
                  </button>
                </div>
              </div>

              {result.recommendedCourse && (
                <div className="card" style={{ borderColor: 'var(--amber)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <div className="badge badge-amber" style={{ marginBottom: 8 }}>
                        <Sparkles size={12} /> Best-Match Recommendation
                      </div>
                      <h4 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>{result.recommendedCourse.title}</h4>
                      <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--slate)' }}>
                        {result.recommendedCourse.short_desc}
                      </p>
                      <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>
                        {result.recommendedCourse.is_free || Number(result.recommendedCourse.price_inr) === 0 ? (
                          <span style={{ color: 'var(--emerald)' }}>FREE</span>
                        ) : (
                          `₹${Number(result.recommendedCourse.price_inr || 0).toLocaleString('en-IN')}`
                        )}
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--slate)', marginLeft: 8 }}>
                          ({result.recommendedCourse.duration})
                        </span>
                      </div>
                    </div>
                    {result.recommendedCourse.is_coming_soon ? (
                      <span className="badge badge-amber" style={{ alignSelf: 'center', padding: '8px 14px' }}>
                        Coming Soon
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => onAddToCart(result.recommendedCourse)}
                      >
                        <ShoppingCart size={16} />{' '}
                        {result.recommendedCourse.is_free || Number(result.recommendedCourse.price_inr) === 0
                          ? 'Enroll Free'
                          : 'Enroll / Add to Cart'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
