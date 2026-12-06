import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock, Sparkles, User } from 'lucide-react';

function getLocalizedBlog(post, lang) {
  if (!post) return { title: '', excerpt: '', content: '', hasHinglish: false };
  const hasHinglish = Boolean(
    (post.title_hi && post.title_hi.trim()) ||
    (post.excerpt_hi && post.excerpt_hi.trim()) ||
    (post.content_hi && post.content_hi.trim())
  );
  const useHi = lang === 'hi';
  return {
    title: useHi && post.title_hi?.trim() ? post.title_hi : post.title,
    excerpt: useHi && post.excerpt_hi?.trim() ? post.excerpt_hi : post.excerpt,
    content: useHi && post.content_hi?.trim() ? post.content_hi : post.content,
    hasHinglish
  };
}

export default function BlogSection({
  copy = {},
  lang = 'en',
  onToggleLang,
  blogs = [],
  loading = false,
  previewMode = false,
  activeSlug = '',
  onExploreMore,
  onOpenArticle,
  onBackToBlog,
  onBack,
  onActiveArticleChange,
  standalone = false
}) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const [selectedCategory, setSelectedCategory] = useState('All');

  const activeArticle = activeSlug
    ? blogs.find((b) => String(b.slug || '') === activeSlug || String(b.id) === activeSlug) || null
    : null;

  useEffect(() => {
    if (onActiveArticleChange) {
      onActiveArticleChange(activeArticle);
    }
  }, [activeArticle, onActiveArticleChange]);

  const handleOpenPost = (post) => {
    if (onOpenArticle) {
      onOpenArticle(post);
    }
  };

  // Dedicated Full Article Page View (/blog/:slug)
  if (!previewMode && activeSlug) {
    if (loading && !activeArticle) {
      return (
        <section className="section" id="blog-article">
          <div className="container" style={{ maxWidth: 840 }}>
            <div className="skeleton-box" style={{ height: 320, width: '100%' }} />
          </div>
        </section>
      );
    }

    if (!activeArticle) {
      return (
        <section className="section" id="blog-article">
          <div className="container" style={{ maxWidth: 780 }}>
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              <h1 style={{ marginTop: 0, fontSize: '1.5rem' }}>{copy.blogNotFound || 'Article not found'}</h1>
              <p style={{ color: 'var(--slate)' }}>
                {copy.blogNotFoundDesc || 'This blog article may have been moved or unpublished.'}
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onBackToBlog}>
                <ArrowLeft size={15} /> {copy.blogBackToAll || 'Back to All Articles'}
              </button>
            </div>
          </div>
        </section>
      );
    }

    const related = blogs.filter((b) => b.id !== activeArticle.id).slice(0, 3);
    const localized = getLocalizedBlog(activeArticle, lang);

    return (
      <section className="section" id="blog-article">
        <div className="container" style={{ maxWidth: 860 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onBackToBlog}
            >
              <ArrowLeft size={15} /> {copy.blogBackToAll || 'Back to All Articles'}
            </button>
            {onToggleLang && (
              <div className="lang-toggle" role="group" aria-label="Article language toggle">
                <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => onToggleLang('en')}>
                  EN
                </button>
                <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => onToggleLang('hi')}>
                  Hinglish
                </button>
              </div>
            )}
          </div>

          <article className="card" style={{ padding: 'clamp(20px, 4vw, 38px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <span className="badge badge-amber">
                {activeArticle.category}
              </span>
              {localized.hasHinglish && (
                <span className="badge badge-navy" style={{ fontSize: '0.72rem' }}>
                  EN / Hinglish
                </span>
              )}
            </div>
            <h1 style={{ margin: '0 0 12px', fontSize: 'clamp(1.6rem, 3.6vw, 2.3rem)', lineHeight: 1.25 }}>
              {localized.title}
            </h1>
            <div
              style={{
                display: 'flex',
                gap: 16,
                flexWrap: 'wrap',
                fontSize: '0.84rem',
                color: 'var(--slate)',
                marginBottom: 22,
                paddingBottom: 16,
                borderBottom: '1px solid var(--border)'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <User size={14} /> {activeArticle.author}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Clock size={14} /> {activeArticle.read_time}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={14} />{' '}
                {new Date(activeArticle.published_at || activeArticle.created_at).toLocaleDateString('en-IN')}
              </span>
            </div>

            {activeArticle.cover_image && (
              <img
                src={activeArticle.cover_image}
                alt={localized.title}
                style={{
                  width: '100%',
                  maxHeight: 380,
                  objectFit: 'cover',
                  borderRadius: 14,
                  marginBottom: 24,
                  display: 'block'
                }}
              />
            )}

            <div
              style={{
                whiteSpace: 'pre-line',
                fontSize: '1.02rem',
                lineHeight: 1.8,
                color: 'var(--navy)'
              }}
            >
              {localized.content}
            </div>
          </article>

          {related.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <h2 style={{ margin: '0 0 16px', fontSize: '1.35rem' }}>
                {copy.blogMoreArticles || 'More Fluency Articles'}
              </h2>
              <div className="courses-grid">
                {related.map((post) => {
                  const relLoc = getLocalizedBlog(post, lang);
                  return (
                    <article key={post.id} className="card course-card" style={{ padding: 18 }}>
                      <div>
                        <span className="badge badge-amber" style={{ marginBottom: 8 }}>{post.category}</span>
                        <h3 style={{ margin: '0 0 8px', fontSize: '1.06rem' }}>{relLoc.title}</h3>
                        <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--slate)' }}>{relLoc.excerpt}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleOpenPost(post)}
                      >
                        <BookOpen size={14} /> {copy.blogReadArticle || 'Read Article'}
                      </button>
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

  const categories = ['All', ...Array.from(new Set(blogs.map((b) => b.category).filter(Boolean)))];
  const filtered = blogs.filter(
    (b) => selectedCategory === 'All' || b.category === selectedCategory
  );
  const visibleBlogs = previewMode ? filtered.slice(0, 3) : filtered;

  return (
    <section
      className="section"
      id="blog"
      style={standalone ? { minHeight: '100dvh', padding: '22px 0 48px' } : undefined}
    >
      <div className="container">
        {standalone && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => (onBack ? onBack() : window.history.back())}
              aria-label="Go back"
            >
              <ArrowLeft size={16} /> Back
            </button>
            {onToggleLang && (
              <div className="lang-toggle" role="group" aria-label="Blog language toggle">
                <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => onToggleLang('en')}>
                  EN
                </button>
                <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => onToggleLang('hi')}>
                  Hinglish
                </button>
              </div>
            )}
          </div>
        )}

        <div className="bj-header">
          <div>
            <div className="bj-eyebrow">
              <Sparkles size={13} /> {copy.blogEyebrow || 'Fluency Journal'}
            </div>
            <HeadingTag className="section-title" style={{ marginBottom: 6 }}>{copy.blogTitle}</HeadingTag>
            <p className="section-desc" style={{ margin: 0 }}>{copy.blogDesc}</p>
          </div>
          {previewMode && onExploreMore && (
            <button type="button" className="btn btn-primary" onClick={onExploreMore}>
              <span>{copy.blogExploreMore || 'Explore All Articles'}</span>
              <ArrowRight size={17} />
            </button>
          )}
        </div>

        {!previewMode && categories.length > 1 && (
          <div className="filter-pills" style={{ marginBottom: 24 }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat === 'All' ? (copy.filterAllShort || 'All') : cat}
              </button>
            ))}
          </div>
        )}

        {loading && blogs.length === 0 ? (
          <div className="courses-grid" aria-busy="true" aria-label="Loading blog articles">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bj-card" style={{ overflow: 'hidden' }}>
                <div className="skeleton-box" style={{ height: 200, borderRadius: 0 }} />
                <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="skeleton-box" style={{ height: 20, width: '35%' }} />
                  <div className="skeleton-box" style={{ height: 24, width: '90%' }} />
                  <div className="skeleton-box" style={{ height: 44, width: '100%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : visibleBlogs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--slate)' }}>
            {copy.blogEmpty || 'No blog articles published yet. Admins can publish articles from the Admin Panel.'}
          </div>
        ) : (
          <div className="courses-grid">
            {visibleBlogs.map((post) => {
              const loc = getLocalizedBlog(post, lang);
              const authorInitial = String(post.author || 'FP').trim().charAt(0).toUpperCase() || 'F';
              const dateLabel = new Date(post.published_at || post.created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });

              return (
                <article key={post.id} className="bj-card animate-fade-up">
                  <button
                    type="button"
                    className="bj-cover-btn"
                    onClick={() => handleOpenPost(post)}
                    aria-label={`Read article: ${loc.title}`}
                  >
                    {post.cover_image ? (
                      <img
                        src={post.cover_image}
                        alt={loc.title}
                        loading="lazy"
                        decoding="async"
                        className="bj-cover-img"
                      />
                    ) : (
                      <div className="bj-cover-fallback" aria-hidden="true">
                        <BookOpen size={36} color="#FDE68A" strokeWidth={1.6} />
                      </div>
                    )}
                    <div className="bj-cover-scrim" aria-hidden="true" />
                    <div className="bj-cover-top" aria-hidden="true">
                      <span className="bj-cat-pill">{post.category || 'Fluency'}</span>
                      {post.read_time && (
                        <span className="bj-time-pill">
                          <Clock size={12} /> {post.read_time}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="bj-body">
                    <div className="bj-meta-strip">
                      <span className="bj-date">
                        <Calendar size={12} /> {dateLabel}
                      </span>
                      {loc.hasHinglish && <span className="bj-lang-chip">EN / Hinglish</span>}
                    </div>

                    <h3 className="bj-title" onClick={() => handleOpenPost(post)}>
                      {loc.title}
                    </h3>
                    <p className="bj-excerpt">{loc.excerpt}</p>
                  </div>

                  <div className="bj-footer">
                    <div className="bj-author">
                      <span className="bj-author-dot" aria-hidden="true">{authorInitial}</span>
                      <span className="bj-author-name">{post.author || 'Fluent Personality'}</span>
                    </div>
                    <button
                      type="button"
                      className="bj-read-btn"
                      onClick={() => handleOpenPost(post)}
                    >
                      <span>{copy.blogReadArticle || 'Read'}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {previewMode && onExploreMore && blogs.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <button type="button" className="btn btn-navy" onClick={onExploreMore}>
              <span>{copy.blogExploreMore || 'Explore All Articles'}</span>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
