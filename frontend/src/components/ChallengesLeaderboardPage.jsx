import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, Calendar, Check, Flame, Trophy } from 'lucide-react';
import { api } from '../api';
import { ParticipantAvatar } from './ChallengesSection';
import Challenge30DayPoster, { CompletedFinisherAvatar, isParticipantCompleted } from './Challenge30DayPoster';

export default function ChallengesLeaderboardPage({ leaderboard, poster = null, copy = {}, onNavigate }) {
  const [activeData, setActiveData] = useState(leaderboard || null);
  const [activePoster, setActivePoster] = useState(poster || null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    setActiveData(leaderboard || null);
  }, [leaderboard]);

  useEffect(() => {
    setActivePoster(poster || null);
  }, [poster]);

  const challenge = activeData?.challenge;
  const allChallenges = Array.isArray(activeData?.allChallenges) ? activeData.allChallenges : [];
  const dates = activeData?.dates || [];
  const participants = [...(activeData?.participants || [])].sort(
    (a, b) =>
      Number(b.completed_days || 0) - Number(a.completed_days || 0) ||
      Number(a.sort_order || 0) - Number(b.sort_order || 0) ||
      Number(a.id || 0) - Number(b.id || 0)
  );
  const totalDays = Math.max(1, Number(challenge?.duration_days || 30));

  const handleSelectChallenge = async (cid) => {
    setSwitching(true);
    try {
      const [lb, poster] = await Promise.all([
        api.getChallengeLeaderboard(cid),
        api.get30DayPoster(cid).catch(() => null)
      ]);
      setActiveData(lb);
      setActivePoster(poster);
    } catch (err) {
      console.error('Failed to switch challenge:', err);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <>
      <section className="section">
        <div className="container" style={{ maxWidth: 1060 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
            <div>
              <div className="section-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {activeData?.isEnabled && (
                  <span className="live-dot-wrap" aria-hidden="true">
                    <span className="live-dot-ping" />
                    <span className="live-dot-core" />
                  </span>
                )}
                <Trophy size={14} /> Joined Challenges Leaderboard
              </div>
              <h1 className="section-title" style={{ marginBottom: 6 }}>
                {challenge?.title || '30-Day Fluency Challenge List'}
              </h1>
              {challenge && (
                <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Calendar size={15} />
                  <span>Start Date: <strong>{challenge.start_date}</strong></span>
                  <span>•</span>
                  <span>Duration: <strong>{totalDays} Days</strong></span>
                  <span>•</span>
                  <span>Participants: <strong>{participants.length}</strong></span>
                </p>
              )}
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('/')}>
              <ArrowLeft size={15} /> Back to Home
            </button>
          </div>

          {allChallenges.length > 1 && (
            <div className="filter-pills" style={{ marginBottom: 18 }}>
              {allChallenges.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`filter-pill ${challenge?.id === ch.id ? 'active' : ''}`}
                  disabled={switching}
                  onClick={() => handleSelectChallenge(ch.id)}
                >
                  {ch.title} ({ch.duration_days}d)
                </button>
              ))}
            </div>
          )}

          {!activeData?.isEnabled ? (
            <div className="card" style={{ textAlign: 'center', padding: 44 }}>
              <Trophy size={36} color="var(--amber)" style={{ marginBottom: 10 }} />
              <h3 style={{ margin: '0 0 8px' }}>No Active Challenge Leaderboard Right Now</h3>
              <p style={{ margin: '0 0 18px', color: 'var(--slate)' }}>
                Our next speaking &amp; fluency challenge will appear here once enabled by Admin.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('/courses')}>
                Explore Courses
              </button>
            </div>
          ) : participants.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--slate)' }}>
              No participants joined yet. Admins can add or import participants from the Admin Panel.
            </div>
          ) : (
            <div
              className="card"
              role="list"
              aria-label="Full Ranked Challenge Participant List"
              style={{
                padding: 0,
                overflow: 'hidden',
                border: '1px solid var(--border)'
              }}
            >
              {participants.map((p, idx) => {
                const tickSet = new Set(p.daily_ticks || []);
                const completed = Number(p.completed_days || 0);
                const isCompleted = isParticipantCompleted(p, totalDays);
                const pct = Math.min(100, Math.round((completed / totalDays) * 100));
                return (
                  <div
                    key={p.id}
                    role="listitem"
                    style={{
                      padding: '18px 20px',
                      borderBottom: idx < participants.length - 1 ? '1px solid var(--border)' : 'none',
                      background: idx === 0 ? 'rgba(245, 158, 11, 0.06)' : 'var(--white)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <span
                          className="badge badge-amber"
                          style={{
                            minWidth: 42,
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            flexShrink: 0
                          }}
                        >
                          <Award size={12} /> #{idx + 1}
                        </span>
                        {isCompleted ? (
                          <CompletedFinisherAvatar name={p.name} photoUrl={p.photo_url} size={44} rank={idx + 1} />
                        ) : (
                          <ParticipantAvatar name={p.name} photoUrl={p.photo_url} size={46} />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <h3 style={{ margin: '0 0 2px', fontSize: '1.08rem', color: 'var(--navy)' }}>{p.name}</h3>
                          <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>{challenge.title}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span className="badge badge-emerald">
                          <Flame size={13} /> {completed} / {totalDays} Days Completed
                        </span>
                        <span className="badge badge-navy">{pct}%</span>
                      </div>
                    </div>

                    {/* Day-by-Day / Date-by-Date Progress Row */}
                    <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
                      <div style={{ display: 'flex', gap: 6, minWidth: 'max-content' }}>
                        {dates.map((d) => {
                          const done = tickSet.has(d.date);
                          return (
                            <div
                              key={d.date}
                              title={`Day ${d.dayNumber} (${d.date}): ${done ? 'Completed' : 'Pending'}`}
                              style={{
                                width: 42,
                                padding: '5px 4px',
                                borderRadius: 8,
                                textAlign: 'center',
                                border: done ? '1px solid var(--emerald)' : '1px solid var(--border)',
                                background: done ? 'rgba(16, 185, 129, 0.16)' : 'var(--cream)',
                                color: done ? 'var(--emerald)' : 'var(--slate)',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 2
                              }}
                            >
                              <span>D{d.dayNumber}</span>
                              <span style={{ fontSize: '0.6rem', opacity: 0.85 }}>{d.label}</span>
                              <span style={{ height: 14, display: 'grid', placeItems: 'center' }}>
                                {done ? <Check size={12} /> : '–'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {activePoster && (
        <Challenge30DayPoster
          poster={activePoster}
          copy={copy}
          previewMode={true}
          onViewMore={() => onNavigate('/challenge-finishers')}
        />
      )}
    </>
  );
}
