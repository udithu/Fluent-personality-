import React from 'react';
import { Camera, PlayCircle } from 'lucide-react';

function toEmbedUrl(url) {
  if (!url) return '';
  try {
    if (url.includes('youtube.com/watch')) {
      const u = new URL(url);
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
    if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1]?.split(/[?&]/)[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (url.includes('youtube.com/embed/')) {
      return url;
    }
  } catch {
    return url;
  }
  return '';
}

export default function ShowcaseSection({ copy, videos = [], photos = [], loading = false, standalone = false }) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const featuredPhoto = photos[0] || null;
  const gridPhotos = photos.slice(1);

  return (
    <section className="section" id="showcase">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Community Proof</div>
            <HeadingTag className="section-title">{copy.showcaseTitle}</HeadingTag>
            <p className="section-desc">{copy.showcaseDesc}</p>
          </div>
        </div>

        {/* Student Videos */}
        <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <PlayCircle size={22} color="var(--amber-hover)" /> Student Video Stories
        </h3>
        {loading && videos.length === 0 ? (
          <div className="videos-grid" style={{ marginBottom: 44 }} aria-busy="true" aria-label="Loading student videos">
            {[1, 2].map((n) => (
              <div key={n} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="skeleton-box" style={{ aspectRatio: '16/9', borderRadius: 0 }} />
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="skeleton-box" style={{ height: 18, width: '40%' }} />
                  <div className="skeleton-box" style={{ height: 22, width: '80%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="card" style={{ marginBottom: 36, color: 'var(--slate)' }}>
            No student videos added yet. Admins can add video links from the Admin Panel.
          </div>
        ) : (
          <div className="videos-grid" style={{ marginBottom: 44 }}>
            {videos.map((v) => {
              const embed = toEmbedUrl(v.video_url);
              return (
                <article key={v.id} className="card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ aspectRatio: '16/9', background: '#0B2545' }}>
                    {embed ? (
                      <iframe
                        src={embed}
                        title={v.title}
                        style={{ width: '100%', height: '100%', border: 0 }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video controls src={v.video_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                  </div>
                  <div style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--navy)' }}>{v.student_name}</strong>
                      {v.course_name && <span className="badge badge-amber">{v.course_name}</span>}
                    </div>
                    <h4 style={{ margin: '0 0 6px', fontSize: '1.08rem' }}>{v.title}</h4>
                    {v.caption && <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--slate)' }}>{v.caption}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Homepage Photo Gallery: 1 Full-Width Featured Image + Grid Below (Min 4 Photos) */}
        <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Camera size={22} color="var(--amber-hover)" /> Live Cohort & Workshop Photo Gallery
        </h3>
        {loading && !featuredPhoto ? (
          <div className="skeleton-box" style={{ height: 260, width: '100%' }} aria-busy="true" aria-label="Loading photo gallery" />
        ) : !featuredPhoto ? (
          <div className="card" style={{ color: 'var(--slate)' }}>
            No gallery photos added yet. Admins can upload or link photos from the Admin Panel.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* 1 Full-Width Featured Photo */}
            <article className="card gallery-card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ position: 'relative', height: 'clamp(240px, 38vw, 400px)', background: 'var(--navy)' }}>
                <img
                  src={featuredPhoto.image_url}
                  alt={featuredPhoto.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, transparent 45%, rgba(11, 37, 69, 0.88) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    padding: 24,
                    color: '#FFFFFF'
                  }}
                >
                  <span className="badge badge-amber" style={{ alignSelf: 'flex-start', marginBottom: 8 }}>
                    Featured • {featuredPhoto.tag || 'Gallery'}
                  </span>
                  <h4 style={{ margin: '0 0 4px', fontSize: '1.45rem', color: '#FFFFFF' }}>{featuredPhoto.title}</h4>
                  {featuredPhoto.caption && (
                    <p style={{ margin: 0, fontSize: '0.94rem', color: '#E2E8F0', maxWidth: 680 }}>
                      {featuredPhoto.caption}
                    </p>
                  )}
                </div>
              </div>
            </article>

            {/* Grid Below (3+ Photos) */}
            {gridPhotos.length > 0 && (
              <div className="gallery-grid">
                {gridPhotos.map((p) => (
                  <article key={p.id} className="card gallery-card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
                    <div style={{ height: 220, background: 'var(--cream)' }}>
                      <img src={p.image_url} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ padding: 16 }}>
                      <span className="badge badge-navy" style={{ marginBottom: 8 }}>{p.tag || 'Gallery'}</span>
                      <h4 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>{p.title}</h4>
                      {p.caption && <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>{p.caption}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
