import React from 'react';
import { ArrowRight, Mic, Sparkles } from 'lucide-react';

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
            padding: '24px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flex: '1 1 360px', minWidth: 0 }}>
            {/* Website Favicon Image inside Branded Badge */}
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: '#FFFFFF',
                border: '2px solid #F59E0B',
                padding: 8,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0
              }}
            >
              <img
                src="/favicon.png"
                alt="Fluent Personality AI Speaking Partner"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = '/icon-192.png';
                }}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', borderRadius: 8 }}
              />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={12} /> {copy.spEyebrow || 'AI Spoken English Coach'}
                </span>
              </div>
              <h2 style={{ margin: '0 0 6px', color: '#FFFFFF', fontSize: 'clamp(1.32rem, 2.5vw, 1.85rem)', lineHeight: 1.25 }}>
                {copy.spTitle || 'AI English Speaking Partner'}
              </h2>
              <p style={{ margin: 0, color: '#E2E8F0', fontSize: '0.93rem', maxWidth: 580, lineHeight: 1.55 }}>
                {copy.spDesc ||
                  'Practice real English conversations hands-free with instant "Say It Like This" corrections and natural Indian Male & Female AI voices.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
            <button type="button" className="btn btn-primary" onClick={onOpen}>
              <Mic size={16} />
              <span>Start Practicing</span>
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
