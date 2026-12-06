import React, { useEffect, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Maximize2, Play, PlayCircle, Sparkles, Volume2, X } from 'lucide-react';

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
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [isPlayingActive, setIsPlayingActive] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);
  const safeVideoIndex = videos.length > 0 ? Math.min(activeVideoIndex, videos.length - 1) : 0;
  const activeVideo = videos[safeVideoIndex] || null;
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

        {/* Student Videos — Cinematic Spotlight Theater */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlayCircle size={22} color="var(--amber-hover)" /> {copy.showcaseVideosTitle || 'Student Video Stories'}
          </h3>
          {videos.length > 0 && (
            <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={12} /> {videos.length} {videos.length === 1 ? 'Real Transformation' : 'Real Transformations'}
            </span>
          )}
        </div>

        {loading && videos.length === 0 ? (
          <div className="vs-theater-wrap" style={{ marginBottom: 44 }} aria-busy="true" aria-label="Loading student videos">
            <div className="skeleton-box" style={{ aspectRatio: '16/9', borderRadius: 16 }} />
          </div>
        ) : videos.length === 0 || !activeVideo ? (
          <div className="card" style={{ marginBottom: 36, color: 'var(--slate)' }}>
            No student videos added yet. Admins can add video links from the Admin Panel.
          </div>
        ) : (() => {
          const activeYtId = extractYouTubeId(activeVideo.video_url);
          const activeEmbed = toEmbedUrl(activeVideo.video_url);
          const studentInitials = String(activeVideo.student_name || 'FP')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0]?.toUpperCase() || '')
            .join('');

          return (
            <div className="vs-theater-wrap animate-fade-up" style={{ marginBottom: 44 }}>
              <div className={`vs-theater-grid ${videos.length === 1 ? 'single-video' : ''}`}>
                {/* Main Featured Cinema Stage */}
                <div className="vs-main-stage">
                  <div className="vs-player-frame">
                    {activeEmbed ? (
                      isPlayingActive ? (
                        <iframe
                          key={activeVideo.id}
                          src={activeEmbed}
                          title={activeVideo.title}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', border: 0 }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <button
                          type="button"
                          className="vs-thumb-trigger"
                          onClick={() => setIsPlayingActive(true)}
                          aria-label={`Play video: ${activeVideo.title}`}
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${activeYtId}/hqdefault.jpg`}
                            alt={activeVideo.title}
                            loading="lazy"
                            decoding="async"
                            className="vs-thumb-img"
                          />
                          <div className="vs-thumb-vignette" aria-hidden="true" />
                          <span className="vs-featured-pill" aria-hidden="true">
                            <Sparkles size={12} /> Featured Story #{safeVideoIndex + 1}
                          </span>
                          <span className="vs-play-orb" aria-hidden="true">
                            <span className="vs-play-ring" />
                            <Play size={28} fill="#0B2545" color="#0B2545" style={{ marginLeft: 3 }} />
                          </span>
                          <span className="vs-watch-hint" aria-hidden="true">
                            <Volume2 size={13} /> Click to Watch Story
                          </span>
                        </button>
                      )
                    ) : (
                      <video
                        key={activeVideo.id}
                        controls
                        preload="none"
                        src={activeVideo.video_url}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    )}
                  </div>

                  {/* Story Details Bar */}
                  <div className="vs-main-meta">
                    <div className="vs-student-row">
                      <div className="vs-student-avatar" aria-hidden="true">
                        {studentInitials}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong className="vs-student-name">{activeVideo.student_name}</strong>
                          {activeVideo.course_name && (
                            <span className="vs-course-chip">{activeVideo.course_name}</span>
                          )}
                        </div>
                        <h4 className="vs-story-title">{activeVideo.title}</h4>
                      </div>
                    </div>
                    {activeVideo.caption && (
                      <p className="vs-story-caption">&ldquo;{activeVideo.caption}&rdquo;</p>
                    )}
                  </div>
                </div>

                {/* Interactive Story Playlist Rail */}
                {videos.length > 1 && (
                  <div className="vs-playlist" role="list" aria-label="Student Video Stories Playlist">
                    <div className="vs-playlist-head">
                      <span>Up Next · Student Stories</span>
                      <span className="vs-playlist-count">
                        {safeVideoIndex + 1} / {videos.length}
                      </span>
                    </div>
                    <div className="vs-playlist-items">
                      {videos.map((v, idx) => {
                        const itemYtId = extractYouTubeId(v.video_url);
                        const isActive = idx === safeVideoIndex;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            role="listitem"
                            className={`vs-playlist-card ${isActive ? 'active' : ''}`}
                            onClick={() => {
                              setActiveVideoIndex(idx);
                              setIsPlayingActive(true);
                            }}
                          >
                            <div className="vs-mini-thumb">
                              {itemYtId ? (
                                <img
                                  src={`https://i.ytimg.com/vi/${itemYtId}/mqdefault.jpg`}
                                  alt={v.title}
                                  loading="lazy"
                                  decoding="async"
                                />
                              ) : (
                                <div className="vs-mini-fallback">
                                  <Play size={18} />
                                </div>
                              )}
                              <span className="vs-mini-play" aria-hidden="true">
                                <Play size={12} fill="#FFFFFF" color="#FFFFFF" />
                              </span>
                            </div>
                            <div className="vs-mini-info">
                              <div className="vs-mini-top">
                                <span className="vs-mini-student">{v.student_name}</span>
                                {isActive && <span className="vs-now-playing">Playing</span>}
                              </div>
                              <div className="vs-mini-title">{v.title}</div>
                              {v.course_name && <div className="vs-mini-course">{v.course_name}</div>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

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
