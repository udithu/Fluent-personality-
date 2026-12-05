import React, { useState } from 'react';
import { CheckCircle2, Lock, MessageSquareWarning, Send, ShieldCheck } from 'lucide-react';
import { api } from '../api';

const CATEGORIES = [
  'General Concern',
  'Course / Batch Experience',
  'Live Class / Mentor Feedback',
  'Technical / Website Issue',
  'Payment / Enrollment Help',
  'Suggestion / Other'
];

export default function AnonymousComplaintSection() {
  const [openForm, setOpenForm] = useState(false);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || message.trim().length < 5) {
      setStatus({ type: 'error', text: 'Please share a brief description of your concern (at least 5 characters).' });
      return;
    }
    setSubmitting(true);
    setStatus({ type: '', text: '' });
    try {
      const res = await api.submitComplaint({ category, message: message.trim(), website });
      setMessage('');
      setStatus({
        type: 'success',
        text:
          res?.message ||
          'Thank you for speaking up. Your anonymous concern has been safely submitted — our team will review and solve it.'
      });
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Could not submit your concern. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="section"
      id="anonymous-complaint"
      style={{ paddingTop: 24, paddingBottom: 12 }}
      aria-label="Anonymous Complaint and Concern Box"
    >
      <div className="container">
        <div
          className="card animate-fade-up"
          style={{
            border: '1px solid var(--border)',
            borderLeft: '5px solid var(--amber)',
            background: 'var(--white)',
            padding: '22px 24px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Lock size={12} /> 100% Anonymous &amp; Safe
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={14} color="var(--emerald)" /> No login or name required
                </span>
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: 'clamp(1.15rem, 2.4vw, 1.4rem)', color: 'var(--navy)' }}>
                Facing any issue or concern? Raise it anonymously — our team will solve it.
              </h2>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)', lineHeight: 1.55 }}>
                Your voice matters to us. Whether it is about a class, mentor, course, or website experience, share it
                freely without revealing your identity and our leadership team will take action.
              </p>
            </div>

            <button
              type="button"
              className={`btn ${openForm ? 'btn-outline' : 'btn-navy'} btn-sm`}
              onClick={() => {
                setOpenForm((v) => !v);
                setStatus({ type: '', text: '' });
              }}
              style={{ flexShrink: 0 }}
            >
              <MessageSquareWarning size={16} />
              <span>{openForm ? 'Hide Form' : 'Raise Anonymous Concern'}</span>
            </button>
          </div>

          {openForm && (
            <form
              onSubmit={handleSubmit}
              style={{
                marginTop: 18,
                paddingTop: 18,
                borderTop: '1px solid var(--border)',
                display: 'grid',
                gap: 12
              }}
            >
              {/* Hidden honeypot field for spam bots */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
                aria-hidden="true"
              />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
                <div>
                  <label className="label" htmlFor="complaint-category">Category (Optional)</label>
                  <select
                    id="complaint-category"
                    className="input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="complaint-message">Your Concern / Feedback (Anonymous)</label>
                <textarea
                  id="complaint-message"
                  className="input"
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the issue clearly so our team can resolve it quickly. Do not include personal details if you prefer complete anonymity..."
                />
              </div>

              {status.text && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    fontSize: '0.86rem',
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
                  {status.type === 'success' && <CheckCircle2 size={16} style={{ flexShrink: 0 }} />}
                  <span>{status.text}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  <Send size={15} />
                  <span>{submitting ? 'Submitting...' : 'Submit Anonymously'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
