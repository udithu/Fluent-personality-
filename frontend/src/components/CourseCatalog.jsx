import React, { useState } from 'react';
import { Award, BookOpen, Check, Clock, Search, ShoppingCart, Sparkles, Zap } from 'lucide-react';

const CATEGORIES = [
  'All',
  'Spoken English',
  'English Writing',
  'Communication & Personality',
  'Value Combos'
];

export default function CourseCatalog({
  copy,
  lang,
  courses,
  categories = [],
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  onViewSyllabus,
  onAddToCart,
  onEnrollFree,
  enrolledIds = [],
  paymentGateway = null,
  loading = false,
  standalone = false
}) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const [pricingFilter, setPricingFilter] = useState('all'); // 'all' | 'free' | 'paid'
  const categoryList =
    Array.isArray(categories) && categories.length > 0
      ? ['All', ...categories.map((c) => (typeof c === 'string' ? c : c.name)).filter(Boolean)]
      : CATEGORIES;

  const filtered = courses.filter((c) => {
    const matchesCategory = selectedCategory === 'All' || c.category === selectedCategory;
    if (!matchesCategory) return false;
    const isFree = c.is_free || c.price_inr === 0;
    if (pricingFilter === 'free' && !isFree) return false;
    if (pricingFilter === 'paid' && isFree) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.short_desc.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.highlights.some((h) => h.toLowerCase().includes(q))
    );
  });

  const freeCount = courses.filter((c) => c.is_free || c.price_inr === 0).length;
  const paidCount = Math.max(0, courses.length - freeCount);

  return (
    <section className="section" id="courses">
      <div className="container">
        <div className="cc-header">
          <div>
            <div className="section-eyebrow">Courses &amp; Programs</div>
            <HeadingTag className="section-title" style={{ marginBottom: 6 }}>{copy.coursesTitle}</HeadingTag>
            <p className="section-desc" style={{ margin: 0 }}>{copy.coursesDesc}</p>
          </div>

          <div className="cc-controls">
            <div className="cc-search-wrap">
              <Search size={16} className="cc-search-icon" />
              <input
                type="search"
                className="input cc-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
              />
            </div>

            <div className="cc-segment" role="group" aria-label="Filter by pricing">
              <button
                type="button"
                className={`cc-seg-btn ${pricingFilter === 'all' ? 'active' : ''}`}
                onClick={() => setPricingFilter('all')}
              >
                All <span className="cc-seg-count">{courses.length}</span>
              </button>
              <button
                type="button"
                className={`cc-seg-btn ${pricingFilter === 'free' ? 'active is-free' : ''}`}
                onClick={() => setPricingFilter('free')}
              >
                Free <span className="cc-seg-count">{freeCount}</span>
              </button>
              <button
                type="button"
                className={`cc-seg-btn ${pricingFilter === 'paid' ? 'active' : ''}`}
                onClick={() => setPricingFilter('paid')}
              >
                Paid <span className="cc-seg-count">{paidCount}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="filter-pills cc-cat-pills" role="tablist" aria-label="Course categories">
          {categoryList.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading && courses.length === 0 ? (
          <div className="courses-grid" aria-busy="true" aria-label="Loading courses">
            {[1, 2, 3].map((n) => (
              <div key={n} className="cc-card" style={{ padding: 22, gap: 14 }}>
                <div className="skeleton-box" style={{ height: 22, width: '42%' }} />
                <div className="skeleton-box" style={{ height: 26, width: '85%' }} />
                <div className="skeleton-box" style={{ height: 54, width: '100%' }} />
                <div className="skeleton-box" style={{ height: 40, width: '100%', marginTop: 12 }} />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <h3 style={{ marginTop: 0 }}>{copy.noCoursesTitle || 'No courses match your filter'}</h3>
            <p style={{ color: 'var(--slate)' }}>{copy.noCoursesDesc || 'Try clearing your search or switching to All categories.'}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSelectedCategory('All');
                setPricingFilter('all');
                setSearchQuery('');
              }}
            >
              {copy.showAllCoursesBtn || 'Show All Courses'}
            </button>
          </div>
        ) : (
          <div className="courses-grid">
            {filtered.map((course) => {
              const isEnrolled = enrolledIds.includes(course.id);
              const isFree = course.is_free || course.price_inr === 0;
              const title = lang === 'hi' && course.title_hi ? course.title_hi : course.title;
              const desc = lang === 'hi' && course.short_desc_hi ? course.short_desc_hi : course.short_desc;
              const discountPct =
                !isFree && course.original_price_inr > course.price_inr
                  ? Math.round(((course.original_price_inr - course.price_inr) / course.original_price_inr) * 100)
                  : 0;
              const tierClass = course.is_coming_soon
                ? 'is-soon'
                : isFree
                ? 'is-free'
                : 'is-paid';

              return (
                <article key={course.id} className={`cc-card ${tierClass} animate-fade-up`}>
                  {/* Sleek top accent bar */}
                  <div className="cc-accent-bar" aria-hidden="true" />

                  {/* Clean tinted header band */}
                  <div className="cc-card-head">
                    <div className="cc-card-badges">
                      <span className="cc-cat-tag">{course.category}</span>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        {course.is_coming_soon && (
                          <span className="cc-pill cc-pill-soon">
                            <Clock size={11} /> Coming Soon
                          </span>
                        )}
                        {isFree ? (
                          <span className="cc-pill cc-pill-free">
                            <Zap size={11} /> FREE
                          </span>
                        ) : course.badge ? (
                          <span className="cc-pill cc-pill-gold">
                            <Sparkles size={11} /> {course.badge}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <h3 className="cc-title">{title}</h3>

                    <div className="cc-meta-row">
                      {course.duration && (
                        <span className="cc-meta-item">
                          <Clock size={13} /> {course.duration}
                        </span>
                      )}
                      {course.level && (
                        <span className="cc-meta-item">
                          <Award size={13} /> {course.level}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Airy card body */}
                  <div className="cc-card-body">
                    <p className="cc-desc">{desc}</p>

                    <ul className="cc-highlights">
                      {course.highlights.slice(0, 3).map((h, i) => (
                        <li key={i} className="cc-highlight-item">
                          <span className="cc-check-dot" aria-hidden="true">
                            <Check size={11} strokeWidth={3} />
                          </span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Clean pricing & CTA footer */}
                  <div className="cc-card-footer">
                    <div className="cc-price-row">
                      {isFree ? (
                        <div className="cc-price-group">
                          <span className="cc-price-val is-free">FREE</span>
                          {course.original_price_inr > 0 && (
                            <span className="cc-price-mrp">
                              ₹{course.original_price_inr.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="cc-price-group">
                          <span className="cc-price-val">
                            ₹{course.price_inr.toLocaleString('en-IN')}
                          </span>
                          {course.original_price_inr > course.price_inr && (
                            <span className="cc-price-mrp">
                              ₹{course.original_price_inr.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}
                      {discountPct > 0 && <span className="cc-discount-tag">{discountPct}% OFF</span>}
                    </div>

                    <div className="cc-actions">
                      <button type="button" className="btn btn-outline btn-sm cc-btn" onClick={() => onViewSyllabus(course)}>
                        <BookOpen size={15} />
                        <span>{copy.syllabusBtn || 'Syllabus'}</span>
                      </button>

                      {course.is_coming_soon ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm cc-btn"
                          disabled
                          style={{ opacity: 0.65, cursor: 'not-allowed' }}
                        >
                          <Clock size={15} />
                          <span>{copy.comingSoonLabel || 'Coming Soon'}</span>
                        </button>
                      ) : isEnrolled ? (
                        <button type="button" className="btn btn-navy btn-sm cc-btn" onClick={() => onViewSyllabus(course)}>
                          <Check size={15} />
                          <span>{copy.enrolledLabel || 'Enrolled'}</span>
                        </button>
                      ) : isFree ? (
                        <button type="button" className="btn btn-sm cc-btn cc-btn-free" onClick={() => onEnrollFree(course)}>
                          <Zap size={15} />
                          <span>{copy.enrollFreeBtn || 'Enroll Free'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm cc-btn ${paymentGateway?.configured ? 'btn-primary' : 'btn-outline'}`}
                          onClick={() => onAddToCart(course)}
                          title={
                            paymentGateway?.configured
                              ? 'Proceed to payment'
                              : 'Payment gateway is not configured yet in Admin settings'
                          }
                        >
                          <ShoppingCart size={15} />
                          <span>{paymentGateway?.configured ? 'Buy Now' : 'Setup Pending'}</span>
                        </button>
                      )}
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
