import React from 'react';
import { ArrowRight, Mic, Sparkles, Volume2 } from 'lucide-react';

export default function SpeakingPartnerBanner({ copy = {}, onOpen }) {
  return (
    <section className="section" style={{ paddingTop: 18, paddingBottom: 18 }} aria-label="AI English Speaking Partner">
      <div className="container">
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #0B2545 0%, #163A63 65%, #0B2545 100%)',
            border: '2px solid rgba(245, 158, 11, 0.55)',
            color: '#FFFFFF',
            padding: '26px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20
          }}
        >
          <div style={{ flex: '1 1 360px', minWidth: 0 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sparkles size={12} /> {copy.spEyebrow || 'AI Spoken English Coach'}
              </span>
              <span
                style={{
                  fontSize: '0.78rem',
                  color: '#FDE68A',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <Mic size={13} /> Hands-Free Mic
              </span>
              <span
                style={{
                  fontSize: '0.78rem',
                  color: '#CBD5E1',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <Volume2 size={13} /> Indian English Voice (en-IN)
              </span>
            </div>

            <h2 style={{ margin: '0 0 8px', color: '#FFFFFF', fontSize: 'clamp(1.38rem, 2.6vw, 1.95rem)', lineHeight: 1.25 }}>
              {copy.spTitle || 'AI English Speaking Partner'}
            </h2>
            <p style={{ margin: 0, color: '#E2E8F0', fontSize: '0.95rem', maxWidth: 620, lineHeight: 1.6 }}>
              {copy.spDesc ||
                'Speak hands-free with instant "Say It Like This" corrections tailored to Beginner, Intermediate, or Pro level — and build real spoken confidence every day.'}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={onOpen}>
              <Mic size={16} />
              <span>Start Speaking Partner</span>
              <ArrowRight size={16} />
            </button>
            <span style={{ fontSize: '0.76rem', color: '#CBD5E1' }}>
              Beginner • Intermediate • Pro
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
