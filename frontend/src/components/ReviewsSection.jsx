import React from 'react';
import { ArrowRight, MessageSquarePlus, Quote, Star } from 'lucide-react';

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

export function StarRatingDisplay({ rating = 5, size = 15 }) {
  const safe = Math.max(1, Math.min(5, Math.round(Number(rating || 5))));
  return (
    <span
      style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
      aria-label={`${safe} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          color={n <= safe ? '#F59E0B' : 'var(--border)'}
          fill={n <= safe ? '#F59E0B' : 'none'}
        />
      ))}
    </span>
  );
}

export default function ReviewsSection({ copy = {}, reviews = [], stats = {}, onOpenReviews, onWriteReview }) {
  const topReviews = (Array.isArray(reviews) ? reviews : []).slice(0, 3);
  const totalCount = Number(stats?.count ?? reviews.length ?? 0);
  const avgRating = Number(stats?.averageRating || 0);

  return (
    <section className="section" id="reviews-preview">
      <div className="container">
        <div
          className="section-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 16
          }}
        >
          <div>
            <div className="section-eyebrow">{copy.reviewsEyebrow || 'Learner Stories'}</div>
            <h2 className="section-title">{copy.reviewsTitle || 'What Our Learners Say'}</h2>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              {copy.reviewsDesc ||
                'Real feedback from students and professionals improving their spoken English and personality with Fluent Personality.'}
            </p>
            {totalCount > 0 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <StarRatingDisplay rating={avgRating} size={16} />
                <strong style={{ color: 'var(--navy)', fontSize: '0.96rem' }}>{avgRating.toFixed(1)} / 5</strong>
                <span style={{ color: 'var(--slate)', fontSize: '0.86rem' }}>
                  ({totalCount} {copy.reviewsTotalLabel || 'Approved Reviews'})
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenReviews}>
              <span>{copy.reviewsReadAll || 'Read All Reviews'}</span>
              <ArrowRight size={15} />
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onWriteReview || onOpenReviews}>
              <MessageSquarePlus size={15} />
              <span>{copy.reviewsWriteBtn || 'Write a Review'}</span>
            </button>
          </div>
        </div>

        {topReviews.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
            <Quote size={28} color="#F59E0B" style={{ marginBottom: 10 }} />
            <p style={{ margin: '0 0 16px', color: 'var(--slate)', fontSize: '0.95rem' }}>
              {copy.reviewsEmptyHome || 'Be the first learner to share your Fluent Personality experience!'}
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onWriteReview || onOpenReviews}>
              <MessageSquarePlus size={15} /> {copy.reviewsWriteBtn || 'Write a Review'}
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
              gap: 18
            }}
          >
            {topReviews.map((r) => (
              <article
                key={r.id}
                className="card animate-fade-up"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  borderTop: '3px solid #F59E0B'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <StarRatingDisplay rating={r.rating} size={15} />
                    <Quote size={18} color="rgba(245, 158, 11, 0.55)" aria-hidden="true" />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.93rem', color: 'var(--navy)', lineHeight: 1.65 }}>
                    “{r.review_text}”
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 11, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
                      color: '#FDE68A',
                      border: '2px solid #F59E0B',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      flexShrink: 0
                    }}
                  >
                    {getInitials(r.name)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--navy)', wordBreak: 'break-word' }}>
                      {r.name}
                    </div>
                    {r.role_or_course && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--slate)', wordBreak: 'break-word' }}>
                        {r.role_or_course}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
