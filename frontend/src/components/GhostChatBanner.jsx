import React from 'react';
import { ArrowRight, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';

function FlatChatIllustration() {
  return (
    <svg
      viewBox="0 0 320 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', maxWidth: 290, height: 'auto', display: 'block' }}
      aria-hidden="true"
    >
      {/* Flat 2D background panel */}
      <rect x="12" y="14" width="296" height="142" rx="18" fill="#13315C" stroke="#234B82" strokeWidth="2" />

      {/* Left speaker flat avatar */}
      <circle cx="62" cy="64" r="20" fill="#F59E0B" />
      <circle cx="62" cy="58" r="7" fill="#0B2545" />
      <path d="M49 77C52 70 72 70 75 77" stroke="#0B2545" strokeWidth="3.5" strokeLinecap="round" />

      {/* Speech bubble 1 (flat 2D) */}
      <rect x="94" y="34" width="144" height="36" rx="12" fill="#FAF8F5" />
      <path d="M94 54L84 60L94 64" fill="#FAF8F5" />
      <line x1="108" y1="47" x2="196" y2="47" stroke="#0B2545" strokeWidth="3" strokeLinecap="round" />
      <line x1="108" y1="58" x2="168" y2="58" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />

      {/* Right speaker flat avatar */}
      <circle cx="258" cy="108" r="20" fill="#10B981" />
      <circle cx="258" cy="102" r="7" fill="#0B2545" />
      <path d="M245 121C248 114 268 114 271 121" stroke="#0B2545" strokeWidth="3.5" strokeLinecap="round" />

      {/* Speech bubble 2 (flat 2D) */}
      <rect x="82" y="88" width="144" height="38" rx="12" fill="#F59E0B" />
      <path d="M226 108L236 114L226 118" fill="#F59E0B" />
      <line x1="98" y1="101" x2="188" y2="101" stroke="#0B2545" strokeWidth="3" strokeLinecap="round" />
      <line x1="98" y1="113" x2="162" y2="113" stroke="#0B2545" strokeWidth="2.5" strokeLinecap="round" />

      {/* Flat sound wave lines */}
      <path d="M250 42C258 46 258 58 250 62" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M259 37C270 43 270 61 259 67" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function GhostChatBanner({ copy = {}, onOpenChat }) {
  return (
    <section className="section" style={{ paddingTop: 28, paddingBottom: 12 }}>
      <div className="container">
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #0B2545 0%, #13315C 100%)',
            color: '#FFFFFF',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: 24,
            alignItems: 'center',
            padding: '28px 30px'
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
              <span className="badge badge-amber">
                <Sparkles size={12} /> {copy.chatBannerBadge || 'English Room • Live Practice'}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#6EE7B7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={14} /> Moderated &amp; Safe
              </span>
            </div>

            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(1.45rem, 2.5vw, 2rem)', color: '#FFFFFF' }}>
              {copy.chatBannerTitle || 'Join English Live Chat Room'}
            </h2>
            <p style={{ margin: '0 0 18px', color: '#CBD5E1', fontSize: '0.96rem', maxWidth: 560 }}>
              {copy.chatBannerDesc ||
                'Practice real-time English with fellow learners using text, photos, and voice notes. Instant Guest ID login, @mentions, and private 1-on-1 practice—with zero chat history stored.'}
            </p>

            <button type="button" className="btn btn-primary btn-lg" onClick={onOpenChat}>
              <MessageCircle size={18} />
              <span>{copy.chatBannerBtn || 'Join English Live Chat Room'}</span>
              <ArrowRight size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <FlatChatIllustration />
          </div>
        </div>
      </div>
    </section>
  );
}
