import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, MessageSquareWarning, Send, ShieldCheck, Wrench } from 'lucide-react';
import { api } from '../api';

const CATEGORIES_EN = [
  'General Concern',
  'Course / Batch Experience',
  'Live Class / Mentor Feedback',
  'Technical / Website Issue',
  'Payment / Enrollment Help',
  'Suggestion / Other'
];

const CATEGORIES_HI = [
  'General Concern (Samanya Samasya)',
  'Course / Batch Experience',
  'Live Class / Mentor Feedback',
  'Technical / Website Issue',
  'Payment / Enrollment Help',
  'Suggestion / Anya'
];

export default function AnonymousComplaintPage({ copy, lang = 'en', onNavigate }) {
  const categories = lang === 'hi' ? CATEGORIES_HI : CATEGORIES_EN;
  const [category, setCategory] = useState(categories[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanMsg = message.trim();
    if (!cleanMsg || cleanMsg.length < 5) {
      setStatus({
        type: 'error',
        text:
          lang === 'hi'
            ? 'Kripya apni samasya kam se kam 5 aksharon mein likhein.'
            : 'Please share a brief description of your concern (at least 5 characters).'
      });
      return;
    }
    setSubmitting(true);
    setStatus({ type: '', text: '' });
    try {
      const fullMessage = subject.trim() ? `[${subject.trim()}]\n${cleanMsg}` : cleanMsg;
      const res = await api.submitComplaint({ category, message: fullMessage, website });
      setSubject('');
      setMessage('');
      setStatus({
        type: 'success',
        text:
          lang === 'hi'
            ? copy.complaintSuccess
            : res?.message || copy.complaintSuccess
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.message || (lang === 'hi' ? 'Submit nahi ho saka. Kripya dobara koshish karein.' : 'Could not submit your concern. Please try again.')
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section" id="anonymous-complaint-page">
      <div className="container" style={{ maxWidth: 860 }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onNavigate('/')}
          style={{ marginBottom: 18 }}
        >
          <ArrowLeft size={15} /> {copy.complaintBackHome}
        </button>

        <div
          className="card animate-fade-up"
          style={{
            padding: 0,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)'
          }}
        >
          {/* Top Reassuring Navy Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
              color: '#FFFFFF',
              padding: '30px 26px',
              borderBottom: '3px solid #F59E0B'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <span
                className="badge badge-amber"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Lock size={12} /> {copy.complaintBadge}
              </span>
              <span style={{ fontSize: '0.82rem', color: '#E2E8F0', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldCheck size={15} color="#34D399" /> {copy.complaintNoLogin}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#FCD34D', fontWeight: 700, marginBottom: 6 }}>
              {copy.complaintPageEyebrow}
            </div>
            <h1 style={{ margin: '0 0 10px', fontSize: 'clamp(1.45rem, 3.2vw, 2rem)', color: '#FFFFFF', lineHeight: 1.25 }}>
              {copy.complaintPageTitle}
            </h1>
            <p style={{ margin: 0, fontSize: '0.95rem', color: '#CBD5E1', lineHeight: 1.6, maxWidth: 680 }}>
              {copy.complaintPageSubtitle}
            </p>
          </div>

          {/* Form Body */}
          <div style={{ padding: '26px 24px', background: 'var(--white)' }}>
            {/* 3 Reassurance Pillars */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                gap: 12,
                marginBottom: 24
              }}
            >
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Lock size={15} color="var(--amber-hover)" /> {copy.complaintPromise1Title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>{copy.complaintPromise1Desc}</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <MessageSquareWarning size={15} color="var(--amber-hover)" /> {copy.complaintPromise2Title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>{copy.complaintPromise2Desc}</div>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Wrench size={15} color="var(--emerald)" /> {copy.complaintPromise3Title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>{copy.complaintPromise3Desc}</div>
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
              {/* Hidden honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
                aria-hidden="true"
              />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
                <div>
                  <label className="label" htmlFor="complaint-page-category">
                    {copy.complaintCategoryLabel}
                  </label>
                  <select
                    id="complaint-page-category"
                    className="input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="complaint-page-subject">
                    {copy.complaintSubjectLabel}
                  </label>
                  <input
                    id="complaint-page-subject"
                    className="input"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={copy.complaintSubjectPlaceholder}
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="complaint-page-message">
                  {copy.complaintMessageLabel}
                </label>
                <textarea
                  id="complaint-page-message"
                  className="input"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={copy.complaintMessagePlaceholder}
                />
              </div>

              {status.text && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 10,
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background:
                      status.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                    color: status.type === 'success' ? 'var(--emerald)' : 'var(--rose)',
                    border: `1px solid ${status.type === 'success' ? 'var(--emerald)' : 'var(--rose)'}`
                  }}
                >
                  {status.type === 'success' && <CheckCircle2 size={18} style={{ flexShrink: 0 }} />}
                  <span>{status.text}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={16} />
                  <span>{submitting ? copy.complaintSubmitting : copy.complaintSubmitBtn}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
