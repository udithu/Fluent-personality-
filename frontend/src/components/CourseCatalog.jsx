import React, { useState } from 'react';
import { BookOpen, Check, Clock, Search, ShoppingCart, Sparkles, Zap } from 'lucide-react';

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

  return (
    <section className="section" id="courses">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Courses & Programs</div>
            <HeadingTag className="section-title">{copy.coursesTitle}</HeadingTag>
            <p className="section-desc">{copy.coursesDesc}</p>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', minWidth: 230 }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--slate)' }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 36 }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
              />
            </div>

            <div className="lang-toggle">
              <button type="button" className={pricingFilter === 'all' ? 'active' : ''} onClick={() => setPricingFilter('all')}>
                All
              </button>
              <button type="button" className={pricingFilter === 'free' ? 'active' : ''} onClick={() => setPricingFilter('free')}>
                Free
              </button>
              <button type="button" className={pricingFilter === 'paid' ? 'active' : ''} onClick={() => setPricingFilter('paid')}>
                Paid
              </button>
            </div>
          </div>
        </div>

        <div className="filter-pills" role="tablist" aria-label="Course categories">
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
              <div key={n} className="card course-card" style={{ gap: 14 }}>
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

              return (
                <article key={course.id} className="card course-card animate-fade-up">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                      <span className="badge badge-navy">{course.category}</span>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        {course.is_coming_soon && (
                          <span className="badge badge-amber">
                            <Clock size={12} /> Coming Soon
                          </span>
                        )}
                        {isFree ? (
                          <span className="badge badge-emerald">
                            <Zap size={12} /> FREE
                          </span>
                        ) : course.badge ? (
                          <span className="badge badge-amber">
                            <Sparkles size={12} /> {course.badge}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <h3 style={{ margin: '0 0 8px', fontSize: '1.22rem' }}>{title}</h3>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.82rem', color: 'var(--slate)', marginBottom: 12 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={14} /> {course.duration}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 16px', fontSize: '0.92rem', color: 'var(--slate)' }}>{desc}</p>

                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {course.highlights.slice(0, 3).map((h, i) => (
                        <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.86rem' }}>
                          <Check size={16} color="var(--emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
                      {isFree ? (
                        <div>
                          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald)' }}>FREE</span>
                          {course.original_price_inr > 0 && (
                            <span style={{ marginLeft: 8, textDecoration: 'line-through', color: 'var(--slate)', fontSize: '0.88rem' }}>
                              ₹{course.original_price_inr.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div>
                          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)' }}>
                            ₹{course.price_inr.toLocaleString('en-IN')}
                          </span>
                          {course.original_price_inr > course.price_inr && (
                            <span style={{ marginLeft: 8, textDecoration: 'line-through', color: 'var(--slate)', fontSize: '0.88rem' }}>
                              ₹{course.original_price_inr.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}
                      {discountPct > 0 && <span className="badge badge-emerald">{discountPct}% OFF</span>}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => onViewSyllabus(course)}>
                        <BookOpen size={15} />
                        <span>{copy.syllabusBtn || 'Syllabus'}</span>
                      </button>

                      {course.is_coming_soon ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled
                          style={{ opacity: 0.65, cursor: 'not-allowed' }}
                        >
                          <Clock size={15} />
                          <span>{copy.comingSoonLabel || 'Coming Soon'}</span>
                        </button>
                      ) : isEnrolled ? (
                        <button type="button" className="btn btn-navy btn-sm" onClick={() => onViewSyllabus(course)}>
                          <Check size={15} />
                          <span>{copy.enrolledLabel || 'Enrolled'}</span>
                        </button>
                      ) : isFree ? (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => onEnrollFree(course)}>
                          <Zap size={15} />
                          <span>{copy.enrollFreeBtn || 'Enroll Free'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm ${paymentGateway?.configured ? 'btn-primary' : 'btn-outline'}`}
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
