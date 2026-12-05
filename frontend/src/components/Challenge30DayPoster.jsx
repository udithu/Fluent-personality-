import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Calendar, CheckCircle2, ChevronDown, ChevronUp, Sparkles, Trophy } from 'lucide-react';

/**
 * Single consistent completion rule across Home preview, Leaderboard, and Finishers pages.
 * Evaluates each challenge entry strictly against its own completed days and target duration.
 */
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

export function getInitials(name = '') {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'FP'
  );
}

/**
 * Celebratory decorative design frame for participants who completed a challenge.
 * Uses Fluent Personality Golden Amber (#F59E0B) + Deep Navy (#0B2545) concentric rings
 * with a corner trophy seal and safe initials fallback.
 */
export function CompletedFinisherAvatar({ name = '', photoUrl = '', size = 60, rank = null }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const showImage = Boolean(photoUrl && !imgError);
  const badgeSize = Math.max(18, Math.round(size * 0.33));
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
      {/* Inner Deep Navy mat ring */}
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
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: 'cover',
              display: 'block'
            }}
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
              fontSize: Math.max(13, Math.round(size * 0.34)),
              letterSpacing: '0.03em'
            }}
          >
            {getInitials(name)}
          </div>
        )}
      </div>

      {/* Subtle golden sparkle accent at top-left */}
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
          placeItems: 'center',
          boxShadow: '0 2px 6px rgba(11, 37, 69, 0.28)'
        }}
      >
        <Sparkles size={Math.max(8, Math.round(badgeSize * 0.42))} strokeWidth={2.5} />
      </span>

      {/* Corner Completion Trophy Seal at bottom-right */}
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
          placeItems: 'center',
          boxShadow: '0 2px 8px rgba(11, 37, 69, 0.35)'
        }}
      >
        <Trophy size={Math.max(10, Math.round(badgeSize * 0.54))} strokeWidth={2.3} />
      </span>
    </div>
  );
}

export default function Challenge30DayPoster({ poster, copy = {}, previewMode = false, onViewMore }) {
  const [expanded, setExpanded] = useState(false);

  // Show Congratulations Banner ONLY when enabled in Admin AND the challenge has completed its full duration with completed finishers
  if (!poster || poster.enabled === false || !poster.isChallengeCompleted) return null;

  const durationDays = Math.max(1, Number(poster.durationDays || 30));
  const sortedFinishers = [...(Array.isArray(poster.finishers) ? poster.finishers : [])]
    .filter((f) => isParticipantCompleted(f, durationDays))
    .sort((a, b) => Number(b.days_completed || 0) - Number(a.days_completed || 0));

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

            {(poster.challengeTitle || poster.challengeEndDate) && (
              <div
                style={{
                  marginTop: 14,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  fontSize: '0.8rem',
                  color: '#FDE68A',
                  fontWeight: 600
                }}
              >
                {poster.challengeTitle && <span>{poster.challengeTitle}</span>}
                {poster.challengeTitle && poster.challengeEndDate && <span>•</span>}
                {poster.challengeEndDate && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} /> Completed {poster.challengeEndDate}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Ranked Finishers Grid (Compact Top 3 Preview on Home + View More to Dedicated Page) */}
          <div style={{ padding: '26px 24px', background: 'var(--white)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
                gap: 16
              }}
            >
              {visibleFinishers.map((f, idx) => {
                const rank = f.rank || idx + 1;
                const completedDays = Number(f.days_completed || durationDays);
                const challengeName = f.challenge_title || poster.challengeTitle || `${durationDays}-Day Challenge`;
                return (
                  <article
                    key={f.id}
                    style={{
                      padding: 18,
                      borderRadius: 16,
                      background: 'var(--cream)',
                      border: rank === 1 ? '2px solid #F59E0B' : '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <CompletedFinisherAvatar
                        name={f.name}
                        photoUrl={f.photo_url}
                        size={54}
                        rank={rank}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span className="badge badge-amber" style={{ fontSize: '0.7rem' }}>
                            <Award size={11} /> #{rank}
                          </span>
                          <span
                            className="badge badge-emerald"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.7rem' }}
                          >
                            <CheckCircle2 size={11} /> {completedDays}/{durationDays} Days
                          </span>
                        </div>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: '1.04rem',
                            color: 'var(--navy)',
                            marginTop: 5,
                            wordBreak: 'break-word'
                          }}
                        >
                          {f.name}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--slate)', marginTop: 2 }}>
                          {challengeName}
                        </div>
                      </div>
                    </div>

                    {f.note && (
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--slate)', lineHeight: 1.5 }}>
                        “{f.note}”
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            {previewMode && (onViewMore || sortedFinishers.length > 3) && (
              <div style={{ textAlign: 'center', marginTop: 22 }}>
                {onViewMore ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onViewMore}
                  >
                    <span>
                      {copy.challengesShowMore || 'View More'} ({sortedFinishers.length}{' '}
                      {sortedFinishers.length === 1 ? 'Finisher' : 'Finishers'})
                    </span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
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
                        <ChevronDown size={15} /> View More ({sortedFinishers.length - 3} more finisher
                        {sortedFinishers.length - 3 > 1 ? 's' : ''})
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
