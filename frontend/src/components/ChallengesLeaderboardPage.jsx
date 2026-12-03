import React from 'react';
import { ArrowLeft, Calendar, Check, Flame, Trophy } from 'lucide-react';
import { ParticipantAvatar } from './ChallengesSection';

export default function ChallengesLeaderboardPage({ leaderboard, onNavigate }) {
  const challenge = leaderboard?.challenge;
  const dates = leaderboard?.dates || [];
  const participants = leaderboard?.participants || [];
  const totalDays = Math.max(1, Number(challenge?.duration_days || 30));

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 1060 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
          <div>
            <div className="section-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {leaderboard?.isEnabled && (
                <span className="live-dot-wrap" aria-hidden="true">
                  <span className="live-dot-ping" />
                  <span className="live-dot-core" />
                </span>
              )}
              <Trophy size={14} /> Joined Challenges Leaderboard
            </div>
            <h1 className="section-title" style={{ marginBottom: 6 }}>
              {challenge?.title || 'Fluency Challenge Leaderboard'}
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

        {!leaderboard?.isEnabled ? (
          <div className="card" style={{ textAlign: 'center', padding: 44 }}>
            <Trophy size={36} color="var(--amber)" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px' }}>No Active Challenge Leaderboard Right Now</h3>
            <p style={{ margin: '0 0 18px', color: 'var(--slate)' }}>
              Our next speaking & fluency challenge will appear here once enabled by Admin.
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {participants.map((p, idx) => {
              const tickSet = new Set(p.daily_ticks || []);
              const pct = Math.min(100, Math.round((Number(p.completed_days || 0) / totalDays) * 100));
              return (
                <article
                  key={p.id}
                  className="card"
                  style={{
                    borderColor: idx === 0 ? 'var(--amber)' : undefined,
                    padding: 20
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                      <div
                        style={{
                          minWidth: 38,
                          height: 38,
                          borderRadius: 10,
                          background: idx < 3 ? 'var(--amber)' : 'var(--cream)',
                          color: idx < 3 ? '#0B2545' : 'var(--navy)',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: '0.95rem',
                          border: '1px solid var(--border)'
                        }}
                      >
                        #{idx + 1}
                      </div>
                      <ParticipantAvatar name={p.name} photoUrl={p.photo_url} size={52} />
                      <div style={{ minWidth: 0 }}>
                        <h3 style={{ margin: '0 0 2px', fontSize: '1.15rem' }}>{p.name}</h3>
                        <div style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>{challenge.title}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span className="badge badge-emerald">
                        <Flame size={13} /> {p.completed_days} / {totalDays} Days Completed
                      </span>
                      <span className="badge badge-navy">{pct}%</span>
                    </div>
                  </div>

                  {/* Day-by-Day / Date-by-Date Progress Grid */}
                  <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
                    <div style={{ display: 'flex', gap: 6, minWidth: 'max-content' }}>
                      {dates.map((d) => {
                        const done = tickSet.has(d.date);
                        return (
                          <div
                            key={d.date}
                            title={`Day ${d.dayNumber} (${d.date}): ${done ? 'Completed' : 'Pending'}`}
                            style={{
                              width: 44,
                              padding: '6px 4px',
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
                            <span style={{ fontSize: '0.62rem', opacity: 0.85 }}>{d.label}</span>
                            <span style={{ height: 14, display: 'grid', placeItems: 'center' }}>
                              {done ? <Check size={12} /> : '–'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
