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

export function CompletedFinisherAvatar({ name = '', photoUrl = '', size = 50, rank = null }) {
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
  const frameSize = size + 14;
  const isRank1 = rank === 1;
  const isRank2 = rank === 2;
  const isRank3 = rank === 3;

  const ringClass = isRank1
    ? 'fp-champ-ring fp-champ-ring-gold'
    : isRank2
    ? 'fp-champ-ring fp-champ-ring-silver'
    : isRank3
    ? 'fp-champ-ring fp-champ-ring-bronze'
    : 'fp-champ-ring fp-champ-ring-emerald';

  const laurelColor = isRank2 ? '#CBD5E1' : isRank3 ? '#FB923C' : '#F59E0B';
  const ribbonText = isRank1 ? 'CHAMPION' : isRank2 || isRank3 ? `TOP #${rank}` : 'FINISHER';

  return (
    <div
      className="fp-finisher-frame"
      aria-label={`${name} — Challenge Completed`}
    >
      {/* Royal Crown Crest */}
      <span
        className={`fp-champ-crown ${isRank1 ? 'is-gold' : ''}`}
        aria-hidden="true"
      >
        <Crown size={12} fill={isRank2 ? '#E2E8F0' : '#FBBF24'} color={isRank2 ? '#94A3B8' : '#F59E0B'} strokeWidth={2.2} />
      </span>

      {/* Circular Luxury Shimmer Ring + SVG Laurel Wreath */}
      <div
        className="fp-champ-stage"
        style={{ width: frameSize + 14, height: frameSize }}
      >
        {/* Left & Right Golden Laurel Wreath SVG */}
        <svg
          className="fp-champ-laurel"
          viewBox="0 0 100 84"
          fill="none"
          aria-hidden="true"
        >
          {/* Left branch */}
          <path
            d="M20 68 C10 56, 8 38, 16 22"
            stroke={laurelColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.9"
          />
          <ellipse cx="11" cy="48" rx="4.2" ry="2.2" transform="rotate(-32 11 48)" fill={laurelColor} />
          <ellipse cx="11" cy="36" rx="4.2" ry="2.2" transform="rotate(-12 11 36)" fill={laurelColor} />
          <ellipse cx="14" cy="25" rx="3.8" ry="2" transform="rotate(14 14 25)" fill={laurelColor} />
          <ellipse cx="16" cy="59" rx="4.2" ry="2.2" transform="rotate(-52 16 59)" fill={laurelColor} />

          {/* Right branch */}
          <path
            d="M80 68 C90 56, 92 38, 84 22"
            stroke={laurelColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.9"
          />
          <ellipse cx="89" cy="48" rx="4.2" ry="2.2" transform="rotate(32 89 48)" fill={laurelColor} />
          <ellipse cx="89" cy="36" rx="4.2" ry="2.2" transform="rotate(12 89 36)" fill={laurelColor} />
          <ellipse cx="86" cy="25" rx="3.8" ry="2" transform="rotate(-14 86 25)" fill={laurelColor} />
          <ellipse cx="84" cy="59" rx="4.2" ry="2.2" transform="rotate(52 84 59)" fill={laurelColor} />
        </svg>

        {/* Animated Metallic Ring */}
        <div
          className={ringClass}
          style={{ width: frameSize, height: frameSize }}
        >
          <div className="fp-champ-inner">
            {showImage ? (
              <img
                src={photoUrl}
                alt={name}
                loading="lazy"
                decoding="async"
                onError={() => setImgError(true)}
                className="fp-champ-photo"
              />
            ) : (
              <div
                className="fp-champ-initials"
                style={{ fontSize: Math.max(13, Math.round(size * 0.34)) }}
              >
                {initials}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prestige Ribbon Badge */}
      <span
        className={`fp-champ-ribbon ${isRank1 ? 'is-gold' : isRank2 ? 'is-silver' : isRank3 ? 'is-bronze' : 'is-emerald'}`}
        aria-hidden="true"
        title="Challenge Completed"
      >
        <Check size={9} strokeWidth={3.2} /> {ribbonText}
      </span>
    </div>
  );
}

export function ParticipantAvatar({ name = '', photoUrl = '', size = 54, rank = null }) {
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

  const ringBg =
    rank === 1
      ? 'linear-gradient(135deg, #FDE68A 0%, #F59E0B 55%, #B45309 100%)'
      : rank === 2
      ? 'linear-gradient(135deg, #F1F5F9 0%, #94A3B8 55%, #475569 100%)'
      : rank === 3
      ? 'linear-gradient(135deg, #FED7AA 0%, #EA580C 55%, #9A3412 100%)'
      : 'linear-gradient(135deg, #38BDF8 0%, #2563EB 55%, #0B2545 100%)';

  return (
    <div
      className="fp-challenger-ring"
      style={{
        width: size + 6,
        height: size + 6,
        background: ringBg
      }}
    >
      <div className="fp-challenger-inner">
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="fp-champ-photo"
          />
        ) : (
          <div
            className="fp-champ-initials"
            style={{ fontSize: Math.max(13, Math.round(size * 0.35)) }}
          >
            {initials}
          </div>
        )}
      </div>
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

  // Order for visual podium: Desktop places #2 (left), #1 (elevated center), #3 (right) via CSS order
  return (
    <section className="section" style={{ paddingTop: 22, paddingBottom: 22 }}>
      <div className="container">
        <div className="cl-arena animate-fade-up">
          <div className="cl-arena-glow" aria-hidden="true" />

          <div className="cl-arena-inner">
            <div className="cl-arena-head">
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="live-dot-wrap" aria-hidden="true">
                      <span className="live-dot-ping" />
                      <span className="live-dot-core" />
                    </span>
                    <Trophy size={12} /> {copy.challengesTitle || 'Joined Challenges Leaderboard'}
                  </span>
                  <span className="cl-track-pill">
                    <Calendar size={12} /> {totalDays}-{copy.dayTrackLabel || 'Day Track'}
                  </span>
                </div>
                <h2 className="cl-arena-title">{challenge.title}</h2>
              </div>

              {top3.length > 0 && (
                <button type="button" className="btn btn-primary btn-sm" onClick={onShowMore}>
                  <span>{copy.challengesShowMore || 'Full Leaderboard'}</span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>

            {top3.length === 0 ? (
              <div className="cl-empty-box">
                {copy.challengesEmpty || 'Challenge is active! Participants added in the Admin Panel will appear here.'}
              </div>
            ) : (
              <div
                className={`cl-podium-grid count-${top3.length}`}
                role="list"
                aria-label="Top 3 Challenge Leaderboard Podium"
              >
                {top3.map((p, idx) => {
                  const rank = idx + 1;
                  const completed = Number(p.completed_days || 0);
                  const isCompleted = isParticipantCompleted(p, totalDays);
                  const pct = Math.min(100, Math.round((completed / totalDays) * 100));
                  const rankClass = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : 'rank-3';

                  return (
                    <div key={p.id} role="listitem" className={`cl-podium-card ${rankClass}`}>
                      <div className="cl-podium-top">
                        <span className={`cl-rank-medal ${rankClass}`}>
                          <Award size={12} /> #{rank}
                        </span>
                        <span className="cl-pct-chip">{pct}%</span>
                      </div>

                      <div className="cl-podium-avatar">
                        {isCompleted ? (
                          <CompletedFinisherAvatar
                            name={p.name}
                            photoUrl={p.photo_url}
                            size={rank === 1 ? 56 : 48}
                            rank={rank}
                          />
                        ) : (
                          <ParticipantAvatar
                            name={p.name}
                            photoUrl={p.photo_url}
                            size={rank === 1 ? 58 : 50}
                            rank={rank}
                          />
                        )}
                      </div>

                      <div className="cl-podium-name">{p.name}</div>

                      <div className="cl-podium-progress">
                        <div className="cl-progress-track">
                          <div className="cl-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="cl-days-row">
                          <Flame size={13} color="#FBBF24" />
                          <span>
                            {completed} / {totalDays} {copy.daysLabel || 'Days'}
                          </span>
                        </div>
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
