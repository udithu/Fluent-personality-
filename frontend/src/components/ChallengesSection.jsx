import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Calendar, Flame, Sparkles, Trophy } from 'lucide-react';

export function isParticipantCompleted(participant, durationDays = 30) {
  if (!participant) return false;
  const targetDays = Math.max(1, Number(durationDays || participant.duration_days || 30));
  const completedDays = Number(participant.completed_days ?? participant.days_completed ?? 0);
  if (!Number.isFinite(completedDays) || completedDays < targetDays) return false;
  if (typeof participant.is_completed === 'boolean') {
    return participant.is_completed && completedDays >= targetDays;
  }
  return completedDays >= targetDays;
}

export function CompletedFinisherAvatar({ name = '', photoUrl = '', size = 44, rank = null }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const initials =
    String(name || 'FP')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'FP';

  const showImage = Boolean(photoUrl && !imgError);
  const badgeSize = Math.max(16, Math.round(size * 0.34));
  const framePad = Math.max(3, Math.round(size * 0.065));
  const innerMat = Math.max(2, Math.round(size * 0.04));

  return (
    <div
      className="fp-finisher-frame"
      aria-label={`${name} — Challenge Completed`}
      style={{
        position: 'relative',
        width: size + (framePad + innerMat) * 2,
        height: size + (framePad + innerMat) * 2,
        borderRadius: '50%',
        padding: framePad,
        background:
          rank === 1
            ? 'conic-gradient(from 45deg, #F59E0B, #FDE68A, #D97706, #FBBF24, #F59E0B)'
            : 'linear-gradient(135deg, #F59E0B 0%, #FDE68A 48%, #B45309 100%)',
        boxShadow:
          rank === 1
            ? '0 0 0 2px rgba(245, 158, 11, 0.32), 0 6px 16px rgba(11, 37, 69, 0.28)'
            : '0 0 0 2px rgba(245, 158, 11, 0.22), 0 4px 12px rgba(11, 37, 69, 0.2)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          padding: innerMat,
          background: '#0B2545',
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden'
        }}
      >
        {showImage ? (
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
              color: '#FDE68A',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              fontSize: Math.max(12, Math.round(size * 0.34))
            }}
          >
            {initials}
          </div>
        )}
      </div>
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -2,
          left: -2,
          width: Math.max(14, Math.round(badgeSize * 0.72)),
          height: Math.max(14, Math.round(badgeSize * 0.72)),
          borderRadius: '50%',
          background: '#F59E0B',
          color: '#0B2545',
          border: '2px solid #0B2545',
          display: 'grid',
          placeItems: 'center'
        }}
      >
        <Sparkles size={Math.max(8, Math.round(badgeSize * 0.42))} strokeWidth={2.5} />
      </span>
      <span
        aria-hidden="true"
        title="Challenge Completed"
        style={{
          position: 'absolute',
          bottom: -2,
          right: -2,
          width: badgeSize,
          height: badgeSize,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
          color: '#F59E0B',
          border: '2px solid #F59E0B',
          display: 'grid',
          placeItems: 'center'
        }}
      >
        <Trophy size={Math.max(10, Math.round(badgeSize * 0.54))} strokeWidth={2.3} />
      </span>
    </div>
  );
}

export function ParticipantAvatar({ name = '', photoUrl = '', size = 54 }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const initials =
    String(name || 'L')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'L';

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '2px solid var(--border)',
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
        color: '#E2E8F0',
        display: 'grid',
        placeItems: 'center',
        fontWeight: 800,
        fontSize: Math.round(size * 0.36),
        border: '2px solid var(--border)',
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
  // Strictly show only top 3 people on Home page in clean list layout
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
            background: 'linear-gradient(135deg, #0B2545 0%, #13315C 68%, #1E3A5F 100%)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            boxShadow: 'var(--shadow-lg)',
            padding: '26px 22px'
          }}
        >
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="live-dot-wrap" aria-hidden="true">
                      <span className="live-dot-ping" />
                      <span className="live-dot-core" />
                    </span>
                    <Trophy size={12} /> {copy.challengesTitle || 'Joined Challenges Leaderboard'}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#FCA5A5', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    {copy.liveLabel || 'Live'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#E2E8F0', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} /> {totalDays}-{copy.dayTrackLabel || 'Day Track'}
                  </span>
                </div>
                <h2 style={{ margin: 0, color: '#FFFFFF', fontSize: 'clamp(1.38rem, 2.5vw, 1.9rem)' }}>
                  {challenge.title}
                </h2>
              </div>

              <button type="button" className="btn btn-primary btn-sm" onClick={onShowMore}>
                <span>{copy.challengesShowMore || 'View More'}</span>
                <ArrowRight size={16} />
              </button>
            </div>

            {top3.length === 0 ? (
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  borderRadius: 14,
                  padding: 22,
                  color: '#E2E8F0',
                  textAlign: 'center'
                }}
              >
                {copy.challengesEmpty || 'Challenge is active! Participants added in the Admin Panel will appear here.'}
              </div>
            ) : (
              <div
                role="list"
                aria-label="Top 3 Challenge Leaderboard"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 14,
                  overflow: 'hidden',
                  background: 'var(--white)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-md)'
                }}
              >
                {top3.map((p, idx) => {
                  const completed = Number(p.completed_days || 0);
                  const isCompleted = isParticipantCompleted(p, totalDays);
                  const pct = Math.min(100, Math.round((completed / totalDays) * 100));
                  return (
                    <div
                      key={p.id}
                      role="listitem"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        flexWrap: 'wrap',
                        padding: '14px 18px',
                        borderBottom: idx < top3.length - 1 ? '1px solid var(--border)' : 'none',
                        background: idx === 0 ? 'rgba(245, 158, 11, 0.07)' : 'var(--white)',
                        color: 'var(--navy)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 210px', minWidth: 0 }}>
                        <span
                          className="badge badge-amber"
                          style={{
                            minWidth: 38,
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            flexShrink: 0
                          }}
                        >
                          <Award size={12} /> #{idx + 1}
                        </span>
                        {isCompleted ? (
                          <CompletedFinisherAvatar name={p.name} photoUrl={p.photo_url} size={42} rank={idx + 1} />
                        ) : (
                          <ParticipantAvatar name={p.name} photoUrl={p.photo_url} size={44} />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--navy)', wordBreak: 'break-word' }}>
                            {p.name}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>{challenge.title}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '0 1 240px', width: '100%', maxWidth: 240 }}>
                        <div style={{ flex: 1, height: 8, background: 'var(--cream)', borderRadius: 999, overflow: 'hidden', border: '1px solid var(--border)' }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: 'linear-gradient(90deg, var(--amber) 0%, var(--emerald) 100%)',
                              borderRadius: 999
                            }}
                          />
                        </div>
                        <span
                          className="badge badge-emerald"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, fontSize: '0.75rem' }}
                        >
                          <Flame size={12} /> {completed}/{totalDays} {copy.daysLabel || 'Days'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
