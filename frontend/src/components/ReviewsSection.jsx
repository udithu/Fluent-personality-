import React from 'react';
import { ArrowRight, CheckCircle2, MessageSquarePlus, Quote, Sparkles, Star } from 'lucide-react';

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
        <div className="rv-header">
          <div>
            <div className="bj-eyebrow">
              <Sparkles size={13} /> {copy.reviewsEyebrow || 'Learner Stories'}
            </div>
            <h2 className="section-title" style={{ marginBottom: 6 }}>
              {copy.reviewsTitle || 'What Our Learners Say'}
            </h2>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              {copy.reviewsDesc ||
                'Real feedback from students and professionals improving their spoken English and personality with Fluent Personality.'}
            </p>
          </div>

          <div className="rv-header-right">
            {totalCount > 0 && (
              <div className="rv-rating-badge">
                <StarRatingDisplay rating={avgRating} size={15} />
                <span className="rv-rating-score">{avgRating.toFixed(1)} / 5</span>
                <span className="rv-rating-count">({totalCount})</span>
              </div>
            )}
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
        </div>

        {topReviews.length === 0 ? (
          <div className="rv-empty-card animate-fade-up">
            <span className="rv-empty-orb" aria-hidden="true">
              <Quote size={24} color="#07172E" />
            </span>
            <h3 style={{ margin: '0 0 6px', color: '#FFFFFF', fontSize: '1.28rem' }}>
              Share Your Fluent Personality Story
            </h3>
            <p style={{ margin: '0 0 18px', color: '#CBD5E1', fontSize: '0.93rem', maxWidth: 500 }}>
              {copy.reviewsEmptyHome || 'Be the first learner to share your Fluent Personality experience!'}
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onWriteReview || onOpenReviews}>
              <MessageSquarePlus size={15} /> {copy.reviewsWriteBtn || 'Write a Review'}
            </button>
          </div>
        ) : (
          <div className="rv-grid">
            {topReviews.map((r) => (
              <article key={r.id} className="rv-card animate-fade-up">
                <Quote size={54} className="rv-watermark" aria-hidden="true" />

                <div className="rv-card-body">
                  <div className="rv-stars-row">
                    <span className="rv-stars-pill">
                      <StarRatingDisplay rating={r.rating} size={14} />
                    </span>
                    <span className="rv-verified-tag">
                      <CheckCircle2 size={12} color="#10B981" /> Verified
                    </span>
                  </div>

                  <p className="rv-quote-text">
                    &ldquo;{r.review_text}&rdquo;
                  </p>
                </div>

                <div className="rv-author-bar">
                  <div className="rv-avatar" aria-hidden="true">
                    {getInitials(r.name)}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="rv-author-name">{r.name}</div>
                    {r.role_or_course && (
                      <div className="rv-author-role">{r.role_or_course}</div>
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
