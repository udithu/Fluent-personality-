import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, Calendar, CheckCircle2, Flame, Trophy } from 'lucide-react';
import { api } from '../api';
import { CompletedFinisherAvatar, isParticipantCompleted } from './Challenge30DayPoster';

export default function ChallengeFinishersPage({ poster, copy = {}, onNavigate }) {
  const [activePoster, setActivePoster] = useState(poster || null);
  const [loading, setLoading] = useState(!poster);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (poster) {
      setActivePoster(poster);
      setLoading(false);
    } else {
      let alive = true;
      setLoading(true);
      api
        .get30DayPoster()
        .then((data) => {
          if (alive) setActivePoster(data);
        })
        .catch(() => {})
        .finally(() => {
          if (alive) setLoading(false);
        });
      return () => {
        alive = false;
      };
    }
  }, [poster]);

  const handleSelectChallenge = async (cid) => {
    setSwitching(true);
    try {
      const data = await api.get30DayPoster(cid);
      setActivePoster(data);
    } catch (err) {
      console.error('Failed to load challenge finishers:', err);
    } finally {
      setSwitching(false);
    }
  };

  const durationDays = Math.max(1, Number(activePoster?.durationDays || 30));
  const allChallenges = Array.isArray(activePoster?.allChallenges) ? activePoster.allChallenges : [];
  const finishers = [...(Array.isArray(activePoster?.finishers) ? activePoster.finishers : [])]
    .filter((f) => isParticipantCompleted(f, durationDays))
    .sort((a, b) => Number(b.days_completed || 0) - Number(a.days_completed || 0));

  const isVisible = Boolean(
    activePoster && activePoster.enabled !== false && activePoster.isChallengeCompleted && finishers.length > 0
  );

  return (
    <section className="section" aria-label="Completed Challenge Finishers Full List">
      <div className="container" style={{ maxWidth: 1040 }}>
        {/* Top Action Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20
          }}
        >
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('/')}>
            <ArrowLeft size={15} /> Back to Home
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onNavigate('/challenges-leaderboard')}
          >
            <Trophy size={15} /> View Challenge Leaderboard
          </button>
        </div>

        {/* Multi-Challenge Switcher if more than one challenge exists */}
        {allChallenges.length > 1 && (
          <div className="filter-pills" style={{ marginBottom: 18 }}>
            {allChallenges.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={`filter-pill ${activePoster?.challengeId === ch.id ? 'active' : ''}`}
                disabled={switching}
                onClick={() => handleSelectChallenge(ch.id)}
              >
                {ch.title} ({ch.duration_days}d)
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--slate)' }}>
            Loading challenge finishers...
          </div>
        ) : !isVisible ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <Trophy size={38} color="#F59E0B" style={{ marginBottom: 12 }} />
            <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem', color: 'var(--navy)' }}>
              {activePoster?.enabled === false
                ? 'Congratulations Display Currently Disabled'
                : !activePoster?.isChallengeCompleted
                ? 'Challenge Is Still In Progress'
                : 'No Completed Finishers Yet'}
            </h1>
            <p style={{ margin: '0 auto 20px', maxWidth: 540, color: 'var(--slate)', lineHeight: 1.6 }}>
              {activePoster?.enabled === false
                ? 'The Congratulations showcase is currently turned off by Admin.'
                : !activePoster?.isChallengeCompleted
                ? `The Congratulations Wall automatically unlocks once the full ${durationDays}-day challenge completes${
                    activePoster?.challengeEndDate ? ` (${activePoster.challengeEndDate})` : ''
                  }, featuring only participants who completed all ${durationDays} days.`
                : 'Completed challenge finishers will appear here automatically once recorded.'}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('/challenges-leaderboard')}
            >
              View Live Challenge Leaderboard
            </button>
          </div>
        ) : (
          <div
            style={{
              borderRadius: 20,
              overflow: 'hidden',
              border: '2px solid #F59E0B',
              boxShadow: 'var(--shadow-lg)',
              background: 'var(--white)'
            }}
          >
            {/* Celebratory Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #0B2545 0%, #163A63 60%, #0B2545 100%)',
                color: '#FFFFFF',
                padding: '36px 24px 30px',
                textAlign: 'center',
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
                <Trophy size={14} color="#F59E0B" /> {durationDays}-Day Challenge Completed • Hall of Finishers
              </div>

              <h1
                style={{
                  margin: '0 auto 10px',
                  maxWidth: 760,
                  fontSize: 'clamp(1.55rem, 3.4vw, 2.3rem)',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  lineHeight: 1.25
                }}
              >
                {activePoster.title || copy.posterDefaultTitle || 'Congratulations to Our Challenge Finishers!'}
              </h1>

              <p
                style={{
                  margin: '0 auto',
                  maxWidth: 680,
                  fontSize: '0.98rem',
                  color: '#E2E8F0',
                  lineHeight: 1.6
                }}
              >
                {activePoster.message ||
                  copy.posterDefaultMessage ||
                  'Every single day of practice builds unshakable confidence. Celebrating our dedicated learners who completed the full challenge!'}
              </p>

              <div
                style={{
                  marginTop: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  fontSize: '0.84rem',
                  color: '#FDE68A',
                  fontWeight: 600
                }}
              >
                {activePoster.challengeTitle && <span>{activePoster.challengeTitle}</span>}
                {activePoster.challengeStartDate && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} /> {activePoster.challengeStartDate} → {activePoster.challengeEndDate}
                  </span>
                )}
                <span className="badge badge-amber" style={{ fontSize: '0.76rem' }}>
                  {finishers.length} Completed {finishers.length === 1 ? 'Finisher' : 'Finishers'}
                </span>
              </div>
            </div>

            {/* Full Ranked List of Completed Finishers */}
            <div
              role="list"
              aria-label="All Completed Challenge Finishers"
              style={{
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--white)'
              }}
            >
              {finishers.map((f, idx) => {
                const rank = f.rank || idx + 1;
                const completedDays = Number(f.days_completed || durationDays);
                const challengeName = f.challenge_title || activePoster.challengeTitle || `${durationDays}-Day Challenge`;
                return (
                  <article
                    key={f.id}
                    role="listitem"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 16,
                      padding: '20px 24px',
                      borderBottom: idx < finishers.length - 1 ? '1px solid var(--border)' : 'none',
                      background: rank === 1 ? 'rgba(245, 158, 11, 0.08)' : 'var(--white)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: '1 1 280px', minWidth: 0 }}>
                      <span
                        className="badge badge-amber"
                        style={{
                          minWidth: 44,
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '0.84rem',
                          flexShrink: 0
                        }}
                      >
                        <Award size={13} /> #{rank}
                      </span>

                      <CompletedFinisherAvatar
                        name={f.name}
                        photoUrl={f.photo_url}
                        size={60}
                        rank={rank}
                      />

                      <div style={{ minWidth: 0 }}>
                        <h2
                          style={{
                            margin: '0 0 3px',
                            fontSize: '1.12rem',
                            fontWeight: 800,
                            color: 'var(--navy)',
                            wordBreak: 'break-word'
                          }}
                        >
                          {f.name}
                        </h2>
                        <div style={{ fontSize: '0.82rem', color: 'var(--slate)', fontWeight: 600 }}>
                          {challengeName}
                        </div>
                        {f.note && (
                          <p
                            style={{
                              margin: '6px 0 0',
                              fontSize: '0.86rem',
                              color: 'var(--slate)',
                              lineHeight: 1.5
                            }}
                          >
                            “{f.note}”
                          </p>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span
                        className="badge badge-emerald"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem' }}
                      >
                        <CheckCircle2 size={13} /> {completedDays} / {durationDays} Days Completed
                      </span>
                      <span
                        className="badge badge-navy"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.76rem' }}
                      >
                        <Flame size={12} /> 100%
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
