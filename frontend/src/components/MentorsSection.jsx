import React, { useState } from 'react';
import { Award, CheckCircle2, Quote, Sparkles } from 'lucide-react';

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

function MentorCard({ mentor, copy = {} }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(mentor.photo_url && !imgError);

  return (
    <article
      className="card mentor-card animate-fade-up"
      style={{
        padding: 0,
        overflow: 'hidden',
        borderRadius: 20,
        border: '1px solid var(--border)',
        background: 'var(--white)',
        boxShadow: 'var(--shadow-md)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative'
      }}
    >
      {/* Top Executive Portrait Showcase */}
      <div
        style={{
          position: 'relative',
          height: 300,
          background: 'linear-gradient(135deg, #0B2545 0%, #163A63 60%, #0B2545 100%)',
          overflow: 'hidden',
          borderBottom: '3px solid #F59E0B'
        }}
      >
        {showImage ? (
          <img
            src={mentor.photo_url}
            alt={mentor.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
              display: 'block'
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              color: '#FDE68A',
              fontSize: '3rem',
              fontWeight: 800,
              letterSpacing: '0.06em'
            }}
          >
            {getInitials(mentor.name)}
          </div>
        )}

        {/* Soft bottom gradient so badges stay crisp without obscuring the face */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(11,37,69,0.08) 0%, transparent 48%, rgba(11,37,69,0.78) 100%)',
            pointerEvents: 'none'
          }}
        />

        {/* Top-right Verified Mentor Pill */}
        <span
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 10px',
            borderRadius: 999,
            background: 'rgba(11, 37, 69, 0.82)',
            border: '1px solid rgba(245, 158, 11, 0.6)',
            color: '#FDE68A',
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.03em'
          }}
        >
          <CheckCircle2 size={12} color="#10B981" /> {copy.verifiedMentorLabel || 'Verified Mentor'}
        </span>

        {/* Bottom-left Experience Badge */}
        <div
          style={{
            position: 'absolute',
            bottom: 12,
            left: 14,
            right: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap'
          }}
        >
          <span
            className="badge badge-amber"
            style={{
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: '0.76rem'
            }}
          >
            <Award size={13} /> {mentor.experience_years} {copy.yearsExpLabel || 'Years Experience'}
          </span>
        </div>
      </div>

      {/* Mentor Details Body */}
      <div
        style={{
          padding: '22px 22px 18px',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'space-between',
          gap: 16
        }}
      >
        <div>
          {/* Name + Role Accent Header */}
          <div style={{ borderLeft: '3px solid #F59E0B', paddingLeft: 12, marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 3px', fontSize: '1.32rem', color: 'var(--navy)', lineHeight: 1.25 }}>
              {mentor.name}
            </h3>
            <div style={{ color: 'var(--amber-hover)', fontWeight: 700, fontSize: '0.86rem' }}>
              {mentor.role}
            </div>
          </div>

          {/* Bio with Subtle Quote Accent */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Quote size={16} color="rgba(245, 158, 11, 0.6)" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
            <p style={{ margin: 0, fontSize: '0.91rem', color: 'var(--slate)', lineHeight: 1.65 }}>
              {mentor.bio}
            </p>
          </div>
        </div>
      </div>

      {/* Signature Footer Strip */}
      <div
        style={{
          padding: '12px 22px',
          background: 'var(--cream)',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12
        }}
      >
        <span
          style={{
            fontSize: '0.72rem',
            color: 'var(--slate)',
            textTransform: 'uppercase',
            letterSpacing: '0.09em',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5
          }}
        >
          <Sparkles size={12} color="#F59E0B" /> {copy.signatureLabel || 'Signature'}
        </span>
        <div className="mentor-signature" style={{ color: 'var(--navy)' }}>
          {mentor.signature_text || mentor.name}
        </div>
      </div>
    </article>
  );
}

export default function MentorsSection({ copy = {}, mentors = [], standalone = false }) {
  const HeadingTag = standalone ? 'h1' : 'h2';

  return (
    <section
      className="section"
      id="mentors"
      style={{
        background: 'var(--surface-alt)',
        borderTop: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)'
      }}
    >
      <div className="container">
        <div className="section-header" style={{ marginBottom: 30 }}>
          <div>
            <div
              className="section-eyebrow"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Sparkles size={13} color="#F59E0B" /> {copy.mentorsEyebrow || 'Expert Guidance'}
            </div>
            <HeadingTag className="section-title">{copy.mentorsTitle}</HeadingTag>
            <p className="section-desc" style={{ maxWidth: 660 }}>
              {copy.mentorsDesc}
            </p>
          </div>
        </div>

        <div className="mentors-grid">
          {mentors.map((m) => (
            <MentorCard key={m.id} mentor={m} copy={copy} />
          ))}
        </div>
      </div>
    </section>
  );
}
