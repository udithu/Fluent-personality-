import React, { useEffect, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Maximize2, Play, PlayCircle, X } from 'lucide-react';

function extractYouTubeId(url) {
  if (!url) return '';
  try {
    if (url.includes('youtube.com/watch')) {
      const u = new URL(url);
      return u.searchParams.get('v') || '';
    }
    if (url.includes('youtu.be/')) {
      return url.split('youtu.be/')[1]?.split(/[?&]/)[0] || '';
    }
    if (url.includes('youtube.com/embed/')) {
      return url.split('youtube.com/embed/')[1]?.split(/[?&]/)[0] || '';
    }
  } catch {
    return '';
  }
  return '';
}

function toEmbedUrl(url) {
  const ytId = extractYouTubeId(url);
  if (ytId) return `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`;
  return '';
}

export default function ShowcaseSection({ copy, videos = [], photos = [], loading = false, standalone = false }) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  const [playingVideos, setPlayingVideos] = useState({});
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);
  const featuredPhoto = photos[0] || null;
  const gridPhotos = photos.slice(1);
  const activePhoto =
    activePhotoIndex !== null && activePhotoIndex >= 0 && activePhotoIndex < photos.length
      ? photos[activePhotoIndex]
      : null;

  const openPhoto = (idx) => {
    if (idx >= 0 && idx < photos.length) {
      setActivePhotoIndex(idx);
    }
  };

  const closePhoto = () => setActivePhotoIndex(null);

  const showPrevPhoto = (e) => {
    if (e) e.stopPropagation();
    if (photos.length <= 1) return;
    setActivePhotoIndex((prev) => (prev === null ? 0 : (prev - 1 + photos.length) % photos.length));
  };

  const showNextPhoto = (e) => {
    if (e) e.stopPropagation();
    if (photos.length <= 1) return;
    setActivePhotoIndex((prev) => (prev === null ? 0 : (prev + 1) % photos.length));
  };

  useEffect(() => {
    if (activePhotoIndex === null) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActivePhotoIndex(null);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setActivePhotoIndex((prev) => (prev === null ? 0 : (prev - 1 + photos.length) % photos.length));
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setActivePhotoIndex((prev) => (prev === null ? 0 : (prev + 1) % photos.length));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activePhotoIndex, photos.length]);

  return (
    <section className="section" id="showcase">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">{copy.showcaseEyebrow || 'Community Proof'}</div>
            <HeadingTag className="section-title">{copy.showcaseTitle}</HeadingTag>
            <p className="section-desc">{copy.showcaseDesc}</p>
          </div>
        </div>

        {/* Student Videos */}
        <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <PlayCircle size={22} color="var(--amber-hover)" /> {copy.showcaseVideosTitle || 'Student Video Stories'}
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
              const ytId = extractYouTubeId(v.video_url);
              const embed = toEmbedUrl(v.video_url);
              const isPlaying = Boolean(playingVideos[v.id]);
              return (
                <article key={v.id} className="card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ aspectRatio: '16/9', background: '#0B2545', position: 'relative' }}>
                    {embed ? (
                      isPlaying ? (
                        <iframe
                          src={embed}
                          title={v.title}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', border: 0 }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPlayingVideos((prev) => ({ ...prev, [v.id]: true }))}
                          aria-label={`Play video: ${v.title}`}
                          style={{
                            position: 'relative',
                            width: '100%',
                            height: '100%',
                            padding: 0,
                            border: 0,
                            background: '#0B2545',
                            cursor: 'pointer',
                            display: 'block'
                          }}
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
                            alt={v.title}
                            loading="lazy"
                            decoding="async"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.9 }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              width: 64,
                              height: 64,
                              borderRadius: '50%',
                              background: 'rgba(245, 158, 11, 0.95)',
                              color: '#0B2545',
                              display: 'grid',
                              placeItems: 'center',
                              boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                            }}
                          >
                            <Play size={28} fill="#0B2545" style={{ marginLeft: 3 }} />
                          </span>
                        </button>
                      )
                    ) : (
                      <video controls preload="none" src={v.video_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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

        {/* Homepage Photo Gallery: 1 Full-Width Featured Image + Grid Below (Clickable Lightbox) */}
        <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Camera size={22} color="var(--amber-hover)" /> {copy.showcaseGalleryTitle || 'Live Cohort & Workshop Photo Gallery'}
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
              <button
                type="button"
                onClick={() => openPhoto(0)}
                aria-label={`View photo: ${featuredPhoto.title}`}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 'clamp(240px, 38vw, 400px)',
                  background: 'var(--navy)',
                  border: 0,
                  padding: 0,
                  margin: 0,
                  display: 'block',
                  textAlign: 'left',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent'
                }}
              >
                <img
                  src={featuredPhoto.image_url}
                  alt={featuredPhoto.title}
                  loading="lazy"
                  decoding="async"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 14,
                    right: 14,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: 'rgba(11, 37, 69, 0.78)',
                    border: '1px solid rgba(245, 158, 11, 0.65)',
                    color: '#FFFFFF',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    pointerEvents: 'none'
                  }}
                >
                  <Maximize2 size={13} color="#F59E0B" /> {copy.viewPhotoLabel || 'View Photo'}
                </span>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, transparent 45%, rgba(11, 37, 69, 0.88) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    padding: 24,
                    color: '#FFFFFF',
                    pointerEvents: 'none'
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
              </button>
            </article>

            {/* Grid Below (3+ Photos) */}
            {gridPhotos.length > 0 && (
              <div className="gallery-grid">
                {gridPhotos.map((p, idx) => (
                  <article key={p.id} className="card gallery-card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
                    <button
                      type="button"
                      onClick={() => openPhoto(idx + 1)}
                      aria-label={`View photo: ${p.title}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 0,
                        padding: 0,
                        margin: 0,
                        background: 'transparent',
                        color: 'inherit',
                        font: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        touchAction: 'manipulation',
                        WebkitTapHighlightColor: 'transparent'
                      }}
                    >
                      <div style={{ position: 'relative', width: '100%', height: 220, background: 'var(--cream)', overflow: 'hidden' }}>
                        <img
                          src={p.image_url}
                          alt={p.title}
                          loading="lazy"
                          decoding="async"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                        <span
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            top: 10,
                            right: 10,
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: 'rgba(11, 37, 69, 0.78)',
                            border: '1px solid rgba(245, 158, 11, 0.65)',
                            color: '#F59E0B',
                            display: 'grid',
                            placeItems: 'center',
                            pointerEvents: 'none'
                          }}
                        >
                          <Maximize2 size={14} />
                        </span>
                      </div>
                      <div style={{ padding: 16, width: '100%' }}>
                        <span className="badge badge-navy" style={{ marginBottom: 8 }}>{p.tag || 'Gallery'}</span>
                        <h4 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: 'var(--navy)' }}>{p.title}</h4>
                        {p.caption && <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>{p.caption}</p>}
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Responsive Full-Size Photo Lightbox Modal */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title || 'Photo Preview'}
          onClick={closePhoto}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            background: 'rgba(7, 17, 32, 0.9)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 940,
              maxHeight: '92vh',
              borderRadius: 18,
              overflow: 'hidden',
              background: 'var(--white)',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={closePhoto}
              aria-label="Close photo preview"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                zIndex: 5,
                width: 42,
                height: 42,
                borderRadius: '50%',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                background: 'rgba(11, 37, 69, 0.88)',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>

            {/* Full-Size Image Stage */}
            <div
              style={{
                position: 'relative',
                background: '#071120',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 240,
                maxHeight: '68vh',
                overflow: 'hidden'
              }}
            >
              <img
                src={activePhoto.image_url}
                alt={activePhoto.title}
                style={{
                  maxWidth: '100%',
                  maxHeight: '68vh',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevPhoto}
                    aria-label="Previous photo"
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      border: '1px solid rgba(245, 158, 11, 0.55)',
                      background: 'rgba(11, 37, 69, 0.86)',
                      color: '#FFFFFF',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={showNextPhoto}
                    aria-label="Next photo"
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      border: '1px solid rgba(245, 158, 11, 0.55)',
                      background: 'rgba(11, 37, 69, 0.86)',
                      color: '#FFFFFF',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>

            {/* Caption & Details Footer */}
            <div
              style={{
                padding: '16px 20px',
                background: 'var(--white)',
                color: 'var(--navy)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 14,
                flexWrap: 'wrap'
              }}
            >
              <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <span className="badge badge-amber">{activePhoto.tag || 'Gallery'}</span>
                  {photos.length > 1 && (
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--slate)' }}>
                      {activePhotoIndex + 1} / {photos.length}
                    </span>
                  )}
                </div>
                <h4 style={{ margin: '0 0 4px', fontSize: '1.14rem', color: 'var(--navy)' }}>{activePhoto.title}</h4>
                {activePhoto.caption && (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)', lineHeight: 1.55 }}>
                    {activePhoto.caption}
                  </p>
                )}
              </div>

              <button type="button" className="btn btn-outline btn-sm" onClick={closePhoto}>
                {copy.closeLabel || 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
