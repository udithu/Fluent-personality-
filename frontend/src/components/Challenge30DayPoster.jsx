import React from 'react';
import { Award, CheckCircle2, Sparkles, Trophy } from 'lucide-react';

function getInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'FP';
}

export default function Challenge30DayPoster({ poster, copy = {} }) {
  if (!poster || poster.enabled === false) return null;

  const finishers = Array.isArray(poster.finishers) ? poster.finishers : [];
  const closest = Array.isArray(poster.closestParticipants) ? poster.closestParticipants : [];

  return (
    <section
      className="section"
      id="challenge-30day-poster"
      style={{ paddingTop: 12, paddingBottom: 44 }}
      aria-label="30th Day Challenge Congratulations Poster"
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
          {/* Celebratory Deep Navy & Golden Amber Poster Banner */}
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
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(245, 158, 11, 0.2)', border: '1px solid rgba(245, 158, 11, 0.55)', color: '#FDE68A', padding: '6px 14px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 14 }}>
              <Trophy size={14} color="#F59E0B" /> {copy.posterHallBadge || '30-Day Fluency Milestone Hall of Fame'}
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
              {poster.title || copy.posterDefaultTitle || 'Congratulations to Our 30-Day Challenge Finishers!'}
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
                'Every single day of practice builds unshakable confidence. Celebrating our dedicated learners who completed all 30 days!'}
            </p>
          </div>

          {/* Finishers Grid / Graceful Empty State */}
          <div style={{ padding: '26px 24px', background: 'var(--white)' }}>
            {finishers.length > 0 ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 245px), 1fr))',
                  gap: 16
                }}
              >
                {finishers.map((f) => (
                  <article
                    key={f.id}
                    style={{
                      padding: 18,
                      borderRadius: 14,
                      background: 'var(--cream)',
                      border: '1px solid var(--border)',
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
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '2px solid #F59E0B',
                            flexShrink: 0
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            background: '#0B2545',
                            color: '#F59E0B',
                            border: '2px solid #F59E0B',
                            display: 'grid',
                            placeItems: 'center',
                            fontWeight: 800,
                            fontSize: '0.95rem',
                            flexShrink: 0
                          }}
                        >
                          {getInitials(f.name)}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--navy)', wordBreak: 'break-word' }}>
                          {f.name}
                        </div>
                        <span
                          className="badge badge-emerald"
                          style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.72rem' }}
                        >
                          <CheckCircle2 size={12} /> {f.days_completed || 30} / 30 Days Completed
                        </span>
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
            ) : (
              <div style={{ textAlign: 'center', padding: '14px 8px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--amber-hover)', fontWeight: 800, fontSize: '0.92rem', marginBottom: 8 }}>
                  <Sparkles size={16} /> The 30-Day Finishers Wall Awaits Its Next Champions!
                </div>
                <p style={{ margin: '0 auto 16px', maxWidth: 560, fontSize: '0.88rem', color: 'var(--slate)' }}>
                  Complete all 30 days of the speaking challenge to earn your permanent spot on this Congratulations Poster.
                </p>

                {closest.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {closest.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '8px 14px',
                          borderRadius: 999,
                          background: 'var(--cream)',
                          border: '1px solid var(--border)',
                          fontSize: '0.84rem'
                        }}
                      >
                        <Award size={15} color="var(--amber-hover)" />
                        <strong style={{ color: 'var(--navy)' }}>{c.name}</strong>
                        <span className="badge badge-amber" style={{ fontSize: '0.72rem' }}>
                          {c.completed_days} / 30 Days
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
