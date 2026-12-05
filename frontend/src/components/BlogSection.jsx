import React, { useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Clock, User, X } from 'lucide-react';

export default function BlogSection({
  copy,
  blogs = [],
  loading = false,
  previewMode = false,
  onExploreMore,
  onActiveArticleChange,
  standalone = false
}) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState(null);

  const selectArticle = (article) => {
    setActiveArticle(article);
    if (onActiveArticleChange) onActiveArticleChange(article);
  };

  const categories = ['All', ...Array.from(new Set(blogs.map((b) => b.category).filter(Boolean)))];
  const filtered = blogs.filter(
    (b) => selectedCategory === 'All' || b.category === selectedCategory
  );
  const visibleBlogs = previewMode ? filtered.slice(0, 3) : filtered;

  return (
    <section className="section" id="blog">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Fluency Journal</div>
            <HeadingTag className="section-title">{copy.blogTitle}</HeadingTag>
            <p className="section-desc">{copy.blogDesc}</p>
          </div>
          {previewMode && onExploreMore && (
            <button type="button" className="btn btn-primary" onClick={onExploreMore}>
              <span>Explore More</span>
              <ArrowRight size={17} />
            </button>
          )}
        </div>

        {!previewMode && categories.length > 1 && (
          <div className="filter-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {loading && blogs.length === 0 ? (
          <div className="courses-grid" aria-busy="true" aria-label="Loading blog articles">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card course-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="skeleton-box" style={{ height: 180, borderRadius: 0 }} />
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
            No blog articles published yet. Admins can publish articles from the Admin Panel.
          </div>
        ) : (
          <div className="courses-grid">
            {visibleBlogs.map((post) => (
              <article key={post.id} className="card course-card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
                <div>
                  {post.cover_image && (
                    <div style={{ height: 190, background: 'var(--navy)' }}>
                      <img
                        src={post.cover_image}
                        alt={post.title}
                        loading="lazy"
                        decoding="async"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  )}
                  <div style={{ padding: '20px 22px 12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                      <span className="badge badge-amber">{post.category}</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} /> {post.read_time}
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem' }}>{post.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)' }}>{post.excerpt}</p>
                  </div>
                </div>

                <div style={{ padding: '14px 22px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--slate)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <User size={14} /> {post.author}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => selectArticle(post)}
                  >
                    <BookOpen size={14} /> Read Article
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {previewMode && onExploreMore && blogs.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <button type="button" className="btn btn-navy" onClick={onExploreMore}>
              <span>Explore More Blog Articles</span>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>

      {activeArticle && (
        <div className="modal-backdrop" onClick={() => selectArticle(null)}>
          <div className="modal-card" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
              <div>
                <span className="badge badge-amber" style={{ marginBottom: 8 }}>{activeArticle.category}</span>
                <h2 style={{ margin: 0, fontSize: '1.65rem' }}>{activeArticle.title}</h2>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--slate)', marginTop: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <User size={13} /> {activeArticle.author}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={13} /> {activeArticle.read_time}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} /> {new Date(activeArticle.published_at || activeArticle.created_at).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => selectArticle(null)}>
                <X size={20} />
              </button>
            </div>

            {activeArticle.cover_image && (
              <img
                src={activeArticle.cover_image}
                alt={activeArticle.title}
                style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 12, marginBottom: 18 }}
              />
            )}

            <div style={{ whiteSpace: 'pre-line', color: 'var(--navy)', lineHeight: 1.75, fontSize: '0.98rem' }}>
              {activeArticle.content}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
