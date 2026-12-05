import React from 'react';
import { Award } from 'lucide-react';

export default function MentorsSection({ copy, mentors = [], standalone = false }) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  return (
    <section className="section" id="mentors" style={{ background: 'var(--surface-alt)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">{copy.mentorsEyebrow || 'Expert Guidance'}</div>
            <HeadingTag className="section-title">{copy.mentorsTitle}</HeadingTag>
            <p className="section-desc">{copy.mentorsDesc}</p>
          </div>
        </div>

        <div className="mentors-grid">
          {mentors.map((m) => (
            <article key={m.id} className="card mentor-card animate-fade-up" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ position: 'relative', height: 280, background: 'var(--navy)' }}>
                <img
                  src={m.photo_url}
                  alt={m.name}
                  loading="lazy"
                  decoding="async"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                />
                <span
                  className="badge badge-amber"
                  style={{ position: 'absolute', bottom: 12, left: 12, boxShadow: 'var(--shadow-sm)' }}
                >
                  <Award size={13} /> {m.experience_years} {copy.yearsExpLabel || 'Years Experience'}
                </span>
              </div>

              <div style={{ padding: 22, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '1.35rem' }}>{m.name}</h3>
                  <div style={{ color: 'var(--amber-hover)', fontWeight: 700, fontSize: '0.88rem', marginBottom: 10 }}>
                    {m.role}
                  </div>
                  <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--slate)' }}>{m.bio}</p>
                </div>

                <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--slate)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {copy.signatureLabel || 'Signature'}
                  </span>
                  <div className="mentor-signature">{m.signature_text || m.name}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
