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
  const [photoTagFilter, setPhotoTagFilter] = useState('All');
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const safeVideoIndex = videos.length > 0 ? Math.min(activeVideoIndex, videos.length - 1) : 0;
  const activeVideo = videos[safeVideoIndex] || null;

  const photoTags = Array.from(
    new Set(photos.map((p) => String(p.tag || 'Gallery').trim()).filter(Boolean))
  );
  const filteredPhotos =
    photoTagFilter === 'All'
      ? photos
      : photos.filter((p) => String(p.tag || 'Gallery').trim() === photoTagFilter);

  const featuredPhoto = filteredPhotos[0] || null;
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
                        key={`${activeVideo.id}-${isPlayingActive ? 'play' : 'idle'}`}
                        controls
                        autoPlay={isPlayingActive}
                        preload="metadata"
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
                        {safeVideoIndex + 1} / {videos.length}{videos.length > 2 ? ' · Scroll ↕' : ''}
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

        {/* Live Cohort & Workshop Photo Gallery — Editorial Bento Mosaic */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={22} color="var(--amber-hover)" /> {copy.showcaseGalleryTitle || 'Live Cohort & Workshop Photo Gallery'}
          </h3>
          {photos.length > 0 && (
            <span className="badge badge-navy" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Camera size={12} /> {filteredPhotos.length} {filteredPhotos.length === 1 ? 'Moment' : 'Moments'}
            </span>
          )}
        </div>

        {photoTags.length > 1 && (
          <div className="filter-pills" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className={`filter-pill ${photoTagFilter === 'All' ? 'active' : ''}`}
              onClick={() => setPhotoTagFilter('All')}
            >
              All ({photos.length})
            </button>
            {photoTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`filter-pill ${photoTagFilter === tag ? 'active' : ''}`}
                onClick={() => setPhotoTagFilter(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {loading && !featuredPhoto ? (
          <div className="skeleton-box" style={{ height: 320, width: '100%', borderRadius: 20 }} aria-busy="true" aria-label="Loading photo gallery" />
        ) : filteredPhotos.length === 0 ? (
          <div className="card" style={{ color: 'var(--slate)' }}>
            No gallery photos added yet. Admins can upload or link photos from the Admin Panel.
          </div>
        ) : (() => {
          const visiblePhotos =
            standalone || showAllPhotos ? filteredPhotos : filteredPhotos.slice(0, 5);
          const hasMorePhotos = !standalone && filteredPhotos.length > 5;
          return (
            <>
              <div className={`pg-bento-grid ${visiblePhotos.length === 1 ? 'single-photo' : visiblePhotos.length === 2 ? 'two-photos' : ''}`}>
                {visiblePhotos.map((p, idx) => {
                  const originalIndex = photos.findIndex((orig) => orig.id === p.id);
                  const isHeroTile = idx === 0 && visiblePhotos.length >= 3;
                  return (
                    <article
                      key={p.id}
                      className={`pg-tile animate-fade-up ${isHeroTile ? 'pg-tile-hero' : ''}`}
                    >
                      <button
                        type="button"
                        className="pg-tile-btn"
                        onClick={() => openPhoto(originalIndex >= 0 ? originalIndex : idx)}
                        aria-label={`View photo: ${p.title}`}
                      >
                        <img
                          src={p.image_url}
                          alt={p.title}
                          loading="lazy"
                          decoding="async"
                          className="pg-tile-img"
                        />
                        <div className="pg-tile-scrim" aria-hidden="true" />

                        <div className="pg-tile-top" aria-hidden="true">
                          <span className={`pg-tag-pill ${isHeroTile ? 'is-featured' : ''}`}>
                            {isHeroTile ? `★ Featured · ${p.tag || 'Gallery'}` : p.tag || 'Gallery'}
                          </span>
                          <span className="pg-expand-orb">
                            <Maximize2 size={14} />
                          </span>
                        </div>

                        <div className="pg-tile-bottom">
                          <h4 className={`pg-tile-title ${isHeroTile ? 'is-hero' : ''}`}>{p.title}</h4>
                          {p.caption && (
                            <p className="pg-tile-caption">{p.caption}</p>
                          )}
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>

              {hasMorePhotos && (
                <div style={{ textAlign: 'center', marginTop: 22 }}>
                  <button
                    type="button"
                    className={`btn ${showAllPhotos ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => setShowAllPhotos((prev) => !prev)}
                  >
                    <Camera size={16} />
                    <span>
                      {showAllPhotos
                        ? 'Show Less Photos'
                        : `View All Photos (${filteredPhotos.length})`}
                    </span>
                  </button>
                </div>
              )}
            </>
          );
        })()}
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
