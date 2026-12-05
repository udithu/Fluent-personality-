import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Calendar, Check, Crown, Flame, Trophy } from 'lucide-react';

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
  const outerSize = size + 10;

  return (
    <div
      className="fp-finisher-frame"
      aria-label={`${name} — Challenge Completed`}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 3,
        flexShrink: 0
      }}
    >
      {/* Royal Crown cleanly above the frame (zero overlap with photo) */}
      <span
        aria-hidden="true"
        style={{
          width: 22,
          height: 16,
          borderRadius: 999,
          background: '#0B2545',
          border: '1.5px solid #F59E0B',
          color: '#FBBF24',
          display: 'grid',
          placeItems: 'center',
          boxShadow: '0 2px 5px rgba(11, 37, 69, 0.25)'
        }}
      >
        <Crown size={10} fill="#F59E0B" strokeWidth={2} />
      </span>

      {/* Beveled Golden-Emerald Photo Frame (100% unobstructed photo) */}
      <div
        style={{
          width: outerSize,
          height: outerSize,
          borderRadius: 14,
          padding: 3,
          background:
            rank === 1
              ? 'linear-gradient(135deg, #FDE68A 0%, #F59E0B 45%, #10B981 100%)'
              : 'linear-gradient(135deg, #F59E0B 0%, #FBBF24 55%, #0B2545 100%)',
          boxShadow:
            rank === 1
              ? '0 0 0 2px rgba(245, 158, 11, 0.35), 0 4px 12px rgba(11, 37, 69, 0.22)'
              : '0 0 0 1.5px rgba(245, 158, 11, 0.28), 0 3px 8px rgba(11, 37, 69, 0.16)',
          display: 'grid',
          placeItems: 'center'
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 11,
            padding: 2,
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
              style={{ width: '100%', height: '100%', borderRadius: 9, objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 9,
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
      </div>

      {/* Verified emerald-gold pill cleanly below the frame (zero overlap with photo) */}
      <span
        aria-hidden="true"
        title="Challenge Completed"
        style={{
          padding: '1px 7px',
          borderRadius: 999,
          background: 'linear-gradient(90deg, #059669 0%, #10B981 100%)',
          color: '#FFFFFF',
          border: '1px solid #FDE68A',
          fontSize: '0.56rem',
          fontWeight: 800,
          letterSpacing: '0.04em',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          boxShadow: '0 2px 5px rgba(11, 37, 69, 0.22)',
          whiteSpace: 'nowrap',
          lineHeight: 1.3
        }}
      >
        <Check size={9} strokeWidth={3} /> DONE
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

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={onShowMore}>
                <span>{copy.challengesShowMore || 'View More'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
