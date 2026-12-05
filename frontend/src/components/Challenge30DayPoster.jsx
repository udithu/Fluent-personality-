import React, { useState } from 'react';
import { Award, CheckCircle2, ChevronDown, ChevronUp, Trophy } from 'lucide-react';

function getInitials(name = '') {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'FP'
  );
}

export default function Challenge30DayPoster({ poster, copy = {}, previewMode = false }) {
  const [expanded, setExpanded] = useState(false);

  // Show Congratulations Banner ONLY when enabled in Admin AND the challenge has completed its full duration with finishers
  if (!poster || poster.enabled === false || !poster.isChallengeCompleted) return null;

  const durationDays = Math.max(1, Number(poster.durationDays || 30));
  const sortedFinishers = [...(Array.isArray(poster.finishers) ? poster.finishers : [])].sort(
    (a, b) => Number(b.days_completed || 0) - Number(a.days_completed || 0)
  );

  if (sortedFinishers.length === 0) return null;

  const shouldSlice = previewMode && !expanded && sortedFinishers.length > 3;
  const visibleFinishers = shouldSlice ? sortedFinishers.slice(0, 3) : sortedFinishers;

  return (
    <section
      className="section"
      id="challenge-30day-poster"
      style={{ paddingTop: 12, paddingBottom: 44 }}
      aria-label="Challenge Completion Congratulations Banner"
    >
      <div className="container">
        <div
          className="animate-fade-up"
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            border: '2px solid #F59E0B',
            boxShadow: 'var(--shadow-lg)',
            background: 'var(--white)'
          }}
        >
          {/* Celebratory Deep Navy & Golden Amber Congratulations Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0B2545 0%, #163A63 60%, #0B2545 100%)',
              color: '#FFFFFF',
              padding: '32px 24px 28px',
              textAlign: 'center',
              position: 'relative',
              borderBottom: '3px solid #F59E0B'
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(245, 158, 11, 0.2)',
                border: '1px solid rgba(245, 158, 11, 0.55)',
                color: '#FDE68A',
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: 14
              }}
            >
              <Trophy size={14} color="#F59E0B" /> {durationDays}-Day Challenge Completed • Congratulations!
            </div>

            <h2
              style={{
                margin: '0 auto 10px',
                maxWidth: 740,
                fontSize: 'clamp(1.45rem, 3.2vw, 2.15rem)',
                fontWeight: 800,
                color: '#FFFFFF',
                lineHeight: 1.25
              }}
            >
              {poster.title || copy.posterDefaultTitle || 'Congratulations to Our Challenge Finishers!'}
            </h2>

            <p
              style={{
                margin: '0 auto',
                maxWidth: 660,
                fontSize: '0.96rem',
                color: '#E2E8F0',
                lineHeight: 1.6
              }}
            >
              {poster.message ||
                copy.posterDefaultMessage ||
                'Every single day of practice builds unshakable confidence. Celebrating our dedicated learners who completed the full challenge!'}
            </p>
          </div>

          {/* Ranked Finishers Grid (Top 3 on Home + View More) */}
          <div style={{ padding: '26px 24px', background: 'var(--white)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 245px), 1fr))',
                gap: 16
              }}
            >
              {visibleFinishers.map((f, idx) => (
                <article
                  key={f.id}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    background: 'var(--cream)',
                    border: idx === 0 ? '2px solid #F59E0B' : '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {f.photo_url ? (
                      <img
                        src={f.photo_url}
                        alt={f.name}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2px solid #F59E0B',
                          flexShrink: 0
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: '50%',
                          background: '#0B2545',
                          color: '#F59E0B',
                          border: '2px solid #F59E0B',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '0.98rem',
                          flexShrink: 0
                        }}
                      >
                        {getInitials(f.name)}
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="badge badge-amber" style={{ fontSize: '0.7rem' }}>
                          <Award size={11} /> #{idx + 1}
                        </span>
                        <span
                          className="badge badge-emerald"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.7rem' }}
                        >
                          <CheckCircle2 size={11} /> {f.days_completed || durationDays}/{durationDays} Days
                        </span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '1.02rem', color: 'var(--navy)', marginTop: 4, wordBreak: 'break-word' }}>
                        {f.name}
                      </div>
                    </div>
                  </div>

                  {f.note && (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--slate)', lineHeight: 1.5 }}>
                      “{f.note}”
                    </p>
                  )}
                </article>
              ))}
            </div>

            {previewMode && sortedFinishers.length > 3 && (
              <div style={{ textAlign: 'center', marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded ? (
                    <>
                      <ChevronUp size={15} /> Show Top 3 Only
                    </>
                  ) : (
                    <>
                      <ChevronDown size={15} /> View More ({sortedFinishers.length - 3} more finisher{sortedFinishers.length - 3 > 1 ? 's' : ''})
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
