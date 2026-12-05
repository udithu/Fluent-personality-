import React from 'react';
import { ArrowRight, Award, Calendar, Flame, Trophy } from 'lucide-react';

export function ParticipantAvatar({ name = '', photoUrl = '', size = 54 }) {
  const initials = String(name || 'L')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('') || 'L';

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '2px solid var(--amber)',
          flexShrink: 0
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #0B2545 0%, #13315C 100%)',
        color: '#FCD34D',
        display: 'grid',
        placeItems: 'center',
        fontWeight: 800,
        fontSize: Math.round(size * 0.36),
        border: '2px solid var(--amber)',
        flexShrink: 0
      }}
    >
      {initials}
    </div>
  );
}

export default function ChallengesSection({ leaderboard, copy = {}, onShowMore }) {
  if (!leaderboard?.isEnabled || !leaderboard?.challenge) return null;

  const { challenge, participants = [] } = leaderboard;
  const ranked = [...participants].sort(
    (a, b) =>
      Number(b.completed_days || 0) - Number(a.completed_days || 0) ||
      Number(a.sort_order || 0) - Number(b.sort_order || 0) ||
      Number(a.id || 0) - Number(b.id || 0)
  );
  const top3 = ranked.slice(0, 3);
  const totalDays = Math.max(1, Number(challenge.duration_days || 30));

  return (
    <section className="section" style={{ paddingTop: 22, paddingBottom: 22 }}>
      <div className="container">
        <div
          style={{
            position: 'relative',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #0B2545 0%, #13315C 62%, #F59E0B 145%)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            boxShadow: 'var(--shadow-lg)',
            padding: '28px 24px'
          }}
        >
          {/* Subtle curved geometric accent */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: -70,
              top: -70,
              width: 240,
              height: 240,
              borderRadius: '50%',
              background: 'rgba(245, 158, 11, 0.16)',
              pointerEvents: 'none'
            }}
          />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 22 }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="live-dot-wrap" aria-hidden="true">
                      <span className="live-dot-ping" />
                      <span className="live-dot-core" />
                    </span>
                    <Trophy size={12} /> Joined Challenges Leaderboard
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#FCA5A5', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    Live
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#E2E8F0', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} /> {totalDays}-Day Track
                  </span>
                </div>
                <h2 style={{ margin: 0, color: '#FFFFFF', fontSize: 'clamp(1.45rem, 2.5vw, 2rem)' }}>
                  {challenge.title}
                </h2>
              </div>

              <button type="button" className="btn btn-primary" onClick={onShowMore}>
                <span>{copy.challengesShowMore || 'View More'}</span>
                <ArrowRight size={17} />
              </button>
            </div>

            {top3.length === 0 ? (
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  borderRadius: 14,
                  padding: 24,
                  color: '#E2E8F0',
                  textAlign: 'center'
                }}
              >
                Challenge is active! Participants added in the Admin Panel will appear here.
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                  gap: 16
                }}
              >
                {top3.map((p, idx) => {
                  const pct = Math.min(100, Math.round((Number(p.completed_days || 0) / totalDays) * 100));
                  return (
                    <div
                      key={p.id}
                      style={{
                        background: 'var(--white)',
                        color: 'var(--navy)',
                        borderRadius: 16,
                        padding: 18,
                        border: idx === 0 ? '2px solid var(--amber)' : '1px solid var(--border)',
                        boxShadow: 'var(--shadow-md)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <ParticipantAvatar name={p.name} photoUrl={p.photo_url} size={52} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className="badge badge-amber" style={{ fontSize: '0.72rem' }}>
                              <Award size={11} /> #{idx + 1}
                            </span>
                          </div>
                          <h3 style={{ margin: '4px 0 2px', fontSize: '1.1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.name}
                          </h3>
                          <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>{challenge.title}</div>
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', fontWeight: 700, marginBottom: 6 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--emerald)' }}>
                            <Flame size={14} /> {p.completed_days} / {totalDays} Days Completed
                          </span>
                          <span style={{ color: 'var(--amber-hover)' }}>{pct}%</span>
                        </div>
                        <div style={{ height: 8, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--amber)', borderRadius: 999 }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <button type="button" className="btn btn-primary" onClick={onShowMore}>
                <span>Show More • View Full Leaderboard & Daily Progress</span>
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
