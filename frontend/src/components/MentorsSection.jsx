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
    <article className="mf-card animate-fade-up">
      {/* Royal Navy Executive Banner */}
      <div className="mf-banner">
        <span className="mf-exp-pill">
          <Award size={12} /> {mentor.experience_years} {copy.yearsExpLabel || 'Yrs Exp'}
        </span>
        <span className="mf-verified-pill">
          <CheckCircle2 size={12} color="#34D399" /> {copy.verifiedMentorLabel || 'Verified'}
        </span>
      </div>

      {/* Overlapping Gold-Ring Circular Portrait (100% edge-to-edge fill) */}
      <div className="mf-portrait-wrap">
        <div className="mf-portrait-ring">
          <div className="mf-portrait-inner">
            {showImage ? (
              <img
                src={mentor.photo_url}
                alt={mentor.name}
                loading="lazy"
                decoding="async"
                onError={() => setImgError(true)}
                className="mf-portrait-img"
              />
            ) : (
              <div className="mf-portrait-initials">{getInitials(mentor.name)}</div>
            )}
          </div>
        </div>
      </div>

      {/* Identity & Editorial Quote Bio */}
      <div className="mf-body">
        <h3 className="mf-name">{mentor.name}</h3>
        <div className="mf-role">{mentor.role}</div>

        <div className="mf-bio-box">
          <Quote size={15} className="mf-quote-icon" aria-hidden="true" />
          <p className="mf-bio">{mentor.bio}</p>
        </div>
      </div>

      {/* Royal Navy & Gold Signature Seal Strip */}
      <div className="mf-sig-footer">
        <span className="mf-sig-label">
          <Sparkles size={11} color="#F59E0B" /> {copy.signatureLabel || 'Signature'}
        </span>
        <div className="mentor-signature mf-sig-text">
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
