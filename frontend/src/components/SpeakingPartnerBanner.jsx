import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Mic, Sparkles, Volume2 } from 'lucide-react';

export default function SpeakingPartnerBanner({ copy = {}, onOpen }) {
  return (
    <section className="section" style={{ paddingTop: 16, paddingBottom: 16 }} aria-label="AI English Speaking Partner">
      <div className="container">
        <div className="sp-banner-card">
          <div className="sp-banner-grid">
            {/* Left Content: Brand Badge + Headline + Feature Chips */}
            <div style={{ minWidth: 0 }}>
              <div className="sp-banner-brand">
                <div className="sp-banner-avatar">
                  <span className="sp-live-dot" aria-hidden="true" />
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

                <div className="sp-banner-badges">
                  <span className="sp-pill-gold">
                    <Sparkles size={12} /> {copy.spEyebrow || 'Live AI English Coach'}
                  </span>
                  <span className="sp-pill-green">
                    <Clock size={12} /> {copy.spTrialBadge || '5-Min Free Trial'}
                  </span>
                </div>
              </div>

              <h2 className="sp-banner-title">
                {copy.spTitle || 'AI English Speaking Partner'}
              </h2>

              <p className="sp-banner-desc">
                {copy.spDesc ||
                  'Turn Mic ON and speak English freely — if you make a mistake, AI tells you "Say it like this" first and then replies in a natural human voice.'}
              </p>

              <div className="sp-feature-chips">
                <span className="sp-chip">
                  <Mic size={13} color="#F59E0B" /> {copy.spChipMic || 'Hands-Free Mic'}
                </span>
                <span className="sp-chip">
                  <CheckCircle2 size={13} color="#34D399" /> {copy.spChipFix || 'Aise Bolo Correction'}
                </span>
                <span className="sp-chip">
                  <Volume2 size={13} color="#38BDF8" /> {copy.spChipVoice || 'Human AI Voice'}
                </span>
              </div>
            </div>

            {/* Right Glass Panel: Live Flow Preview + Thumb-Friendly CTA */}
            <div className="sp-banner-panel">
              <div className="sp-preview-flow">
                <div className="sp-preview-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.68rem', color: '#FDE68A', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {copy.spPreviewStep1 || '1. Say It Like This (Instant Fix)'}
                    </div>
                    <div style={{ fontWeight: 600, color: '#FFFFFF', marginTop: 2 }}>
                      &ldquo;Yesterday I <span style={{ color: '#6EE7B7' }}>went</span> to the market.&rdquo;
                    </div>
                  </div>
                  <div className="sp-wave-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>

                <div className="sp-preview-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.68rem', color: '#7DD3FC', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {copy.spPreviewStep2 || '2. AI Partner Replies Aloud'}
                    </div>
                    <div style={{ color: '#E2E8F0', marginTop: 2 }}>
                      &ldquo;Nice! What did you buy there?&rdquo;
                    </div>
                  </div>
                </div>
              </div>

              <button type="button" className="sp-cta-btn" onClick={onOpen}>
                <Mic size={18} />
                <span>{copy.spCtaBtn || 'Start Speaking Now'}</span>
                <ArrowRight size={17} />
              </button>

              <div className="sp-cta-sub">
                {copy.spLevelsCaption || 'Beginner • Intermediate • Pro'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
