import React from 'react';
import { ArrowRight, CheckCircle2, Sparkles, Users } from 'lucide-react';
import { HeroStageIllustration } from './VectorIllustrations';

export default function Hero({ copy, settings, onNavigate }) {
  const highlights = Array.isArray(settings.hero_highlights) ? settings.hero_highlights : [];
  const metricItems = highlights.filter((h) => h.visible !== false && h.type !== 'offer');
  const offerItem = highlights.find((h) => h.visible !== false && h.type === 'offer');

  return (
    <section className="hero-section">
      <div className="container hero-grid">
        <div className="animate-fade-up">
          <div className="hero-pill">
            <Sparkles size={15} />
            <span>{copy.heroPill}</span>
          </div>
          <h1 className="hero-title">
            {copy.heroTitlePre}
            <span>{copy.heroTitleAccent}</span>
          </h1>
          <p className="hero-subtitle">{copy.heroSubtitle}</p>

          <div className="hero-ctas">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => onNavigate('/courses')}>
              <span>{copy.heroCtaPrimary}</span>
              <ArrowRight size={18} />
            </button>
            <button
              type="button"
              className="btn btn-lg"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}
              onClick={() => onNavigate('/quiz')}
            >
              <span>{copy.heroCtaSecondary}</span>
            </button>
          </div>

          {metricItems.length > 0 && (
            <div
              className="hero-metrics"
              style={{ gridTemplateColumns: `repeat(${Math.min(3, metricItems.length)}, minmax(0, 1fr))` }}
            >
              {metricItems.map((item) => (
                <div key={item.id}>
                  <div className="hero-metric-val" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {item.id === 'trained' && <Users size={20} />}
                    {item.value}
                  </div>
                  <div className="hero-metric-label">{item.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hero-showcase-card animate-fade-up">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="badge badge-amber">{copy.heroStudioBadge || '2D Interactive Fluency Studio'}</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--emerald)', fontWeight: 700 }}>
              ● {copy.heroFreeStarter || 'Free Starter Open'}
            </span>
          </div>

          <div className="animate-float" style={{ marginBottom: 16 }}>
            <HeroStageIllustration />
          </div>

          <h3 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>
            “{copy.tagline || settings.tagline || 'Think Better, Speak Better, Become Better.'}”
          </h3>
          <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--slate)' }}>
            {copy.heroCardDesc || 'Daily 60-second speaking drills, corporate writing templates, and live mentor guidance.'}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: offerItem?.value ? 'space-between' : 'center',
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: 'var(--emerald)',
              fontSize: '0.84rem',
              fontWeight: 700,
              flexWrap: 'wrap',
              gap: 8
            }}
          >
            {offerItem?.value && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} /> {offerItem.value}
              </span>
            )}
            <button
              type="button"
              className="btn btn-navy btn-sm"
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={() => onNavigate('/contact')}
            >
              Join via Phone Call
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
