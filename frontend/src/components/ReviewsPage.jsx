import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, MessageSquarePlus, Quote, Send, Star } from 'lucide-react';
import { api } from '../api';
import { StarRatingDisplay } from './ReviewsSection';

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

export default function ReviewsPage({
  copy = {},
  reviews = [],
  stats = {},
  courses = [],
  onNavigate,
  onShowToast
}) {
  const [list, setList] = useState(Array.isArray(reviews) ? reviews : []);
  const [summary, setSummary] = useState(stats || { count: 0, averageRating: 0 });
  const [loading, setLoading] = useState(reviews.length === 0);
  const [ratingFilter, setRatingFilter] = useState(0);

  const [form, setForm] = useState({
    name: '',
    role_or_course: '',
    rating: 5,
    review_text: '',
    website: '' // honeypot
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .getReviews()
      .then((res) => {
        if (!alive) return;
        setList(Array.isArray(res.reviews) ? res.reviews : []);
        setSummary(res.stats || { count: 0, averageRating: 0 });
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filteredReviews = ratingFilter === 0 ? list : list.filter((r) => Number(r.rating) === ratingFilter);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedMsg('');

    if (form.name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (form.review_text.trim().length < 10) {
      setError('Please write at least 10 characters in your review.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitReview({
        name: form.name.trim(),
        role_or_course: form.role_or_course.trim(),
        rating: form.rating,
        review_text: form.review_text.trim(),
        website: form.website
      });
      const msg = copy.reviewsSuccessMsg || res.message || 'Thank you! Your review has been submitted for approval.';
      setSubmittedMsg(msg);
      if (onShowToast) onShowToast(msg);
      setForm({ name: '', role_or_course: '', rating: 5, review_text: '', website: '' });
    } catch (err) {
      setError(err.message || 'Could not submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section" aria-label="Learner Reviews Page">
      <div className="container" style={{ maxWidth: 1080 }}>
        {/* Header Row */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 14,
            marginBottom: 24
          }}
        >
          <div>
            <div className="section-eyebrow">{copy.reviewsEyebrow || 'Learner Stories'}</div>
            <h1 className="section-title" style={{ marginBottom: 6 }}>
              {copy.reviewsPageTitle || 'Learner Reviews & Testimonials'}
            </h1>
            <p className="section-desc" style={{ marginBottom: 0 }}>
              {copy.reviewsPageSubtitle ||
                'Honest feedback from our live cohorts, workshops, and daily speaking challenges.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('/')}>
              <ArrowLeft size={15} /> {copy.reviewsBackHome || 'Back to Home'}
            </button>
            <a href="#submit-review-form" className="btn btn-primary btn-sm">
              <MessageSquarePlus size={15} /> {copy.reviewsWriteBtn || 'Write a Review'}
            </a>
          </div>
        </div>

        {/* Summary Banner */}
        <div
          style={{
            borderRadius: 18,
            padding: '22px 24px',
            marginBottom: 24,
            background: 'linear-gradient(135deg, #0B2545 0%, #163A63 65%, #0B2545 100%)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#FDE68A', lineHeight: 1 }}>
                {summary.count > 0 ? Number(summary.averageRating || 0).toFixed(1) : '5.0'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#CBD5E1', marginTop: 4 }}>
                {copy.reviewsAverageLabel || 'Average Rating'}
              </div>
            </div>
            <div>
              <StarRatingDisplay rating={summary.count > 0 ? summary.averageRating : 5} size={18} />
              <div style={{ fontSize: '0.86rem', color: '#E2E8F0', marginTop: 4 }}>
                <strong>{summary.count || 0}</strong> {copy.reviewsTotalLabel || 'Approved Reviews'}
              </div>
            </div>
          </div>

          {/* Star Filter Pills */}
          <div className="filter-pills" style={{ margin: 0 }}>
            <button
              type="button"
              className={`filter-pill ${ratingFilter === 0 ? 'active' : ''}`}
              onClick={() => setRatingFilter(0)}
            >
              {copy.reviewsFilterAll || 'All Ratings'}
            </button>
            {[5, 4, 3].map((star) => (
              <button
                key={star}
                type="button"
                className={`filter-pill ${ratingFilter === star ? 'active' : ''}`}
                onClick={() => setRatingFilter(star)}
              >
                {star} ★
              </button>
            ))}
          </div>
        </div>

        {/* Approved Reviews Grid */}
        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--slate)', marginBottom: 32 }}>
            Loading reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--slate)', marginBottom: 32 }}>
            <Quote size={28} color="#F59E0B" style={{ marginBottom: 10 }} />
            <p style={{ margin: 0 }}>
              {copy.reviewsEmptyPage || 'No approved reviews match this filter yet. Be the first to submit your review below!'}
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
              gap: 18,
              marginBottom: 36
            }}
          >
            {filteredReviews.map((r) => (
              <article
                key={r.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  borderTop: '3px solid #F59E0B'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <StarRatingDisplay rating={r.rating} size={15} />
                    <Quote size={18} color="rgba(245, 158, 11, 0.55)" aria-hidden="true" />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--navy)', lineHeight: 1.65 }}>
                    “{r.review_text}”
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 11, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0B2545 0%, #163A63 100%)',
                      color: '#FDE68A',
                      border: '2px solid #F59E0B',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      flexShrink: 0
                    }}
                  >
                    {getInitials(r.name)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--navy)', wordBreak: 'break-word' }}>
                      {r.name}
                    </div>
                    {r.role_or_course && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--slate)', wordBreak: 'break-word' }}>
                        {r.role_or_course}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Submit a New Review Form */}
        <div
          id="submit-review-form"
          className="card"
          style={{
            maxWidth: 740,
            margin: '0 auto',
            border: '2px solid rgba(245, 158, 11, 0.45)'
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '1.38rem', color: 'var(--navy)' }}>
            {copy.reviewsFormTitle || 'Share Your Experience'}
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--slate)' }}>
            {copy.reviewsFormSubtitle ||
              'Tell other learners how Fluent Personality helped your speaking confidence. Reviews appear after quick team approval.'}
          </p>

          {submittedMsg && (
            <div
              role="status"
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid var(--emerald)',
                color: 'var(--navy)',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: '0.9rem',
                fontWeight: 600
              }}
            >
              <CheckCircle2 size={18} color="var(--emerald)" style={{ flexShrink: 0 }} />
              <span>{submittedMsg}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                padding: '11px 14px',
                borderRadius: 12,
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid #EF4444',
                color: '#B91C1C',
                marginBottom: 16,
                fontSize: '0.88rem',
                fontWeight: 600
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Honeypot field hidden from human users */}
            <div style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }} aria-hidden="true">
              <label htmlFor="review-website-hp">Website</label>
              <input
                id="review-website-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
              <div>
                <label className="label" htmlFor="review-name">
                  {copy.reviewsNameLabel || 'Your Name'} *
                </label>
                <input
                  id="review-name"
                  className="input"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder={copy.reviewsNamePlaceholder || 'e.g., Priya Sharma'}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="label" htmlFor="review-role">
                  {copy.reviewsRoleLabel || 'Course / Program or Role (Optional)'}
                </label>
                <input
                  id="review-role"
                  className="input"
                  list="fp-review-course-suggestions"
                  maxLength={150}
                  placeholder={copy.reviewsRolePlaceholder || 'e.g., 30-Day Fluency Cohort / Working Professional'}
                  value={form.role_or_course}
                  onChange={(e) => setForm((f) => ({ ...f, role_or_course: e.target.value }))}
                />
                {Array.isArray(courses) && courses.length > 0 && (
                  <datalist id="fp-review-course-suggestions">
                    {courses.map((c) => (
                      <option key={c.id} value={c.title} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            <div>
              <span className="label" style={{ display: 'block', marginBottom: 6 }}>
                {copy.reviewsRatingLabel || 'Your Rating'} *
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={form.rating === n}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, rating: n }))}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 4,
                      cursor: 'pointer',
                      display: 'grid',
                      placeItems: 'center'
                    }}
                  >
                    <Star
                      size={26}
                      color={n <= form.rating ? '#F59E0B' : 'var(--border)'}
                      fill={n <= form.rating ? '#F59E0B' : 'none'}
                    />
                  </button>
                ))}
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--navy)', marginLeft: 6 }}>
                  {form.rating} / 5
                </span>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="review-text">
                {copy.reviewsTextLabel || 'Your Review'} *
              </label>
              <textarea
                id="review-text"
                className="input"
                rows={4}
                required
                minLength={10}
                maxLength={1500}
                placeholder={
                  copy.reviewsTextPlaceholder || 'Share what you loved about the classes, mentors, or speaking practice...'
                }
                value={form.review_text}
                onChange={(e) => setForm((f) => ({ ...f, review_text: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>
                {copy.reviewsPendingNote ||
                  'All new reviews are reviewed by our team before publishing to keep feedback genuine.'}
              </span>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={15} /> {submitting ? copy.reviewsSubmitting || 'Submitting...' : copy.reviewsSubmitBtn || 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
