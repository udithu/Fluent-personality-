import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';

export default function GhostChatBanner({ copy = {}, onOpenChat }) {
  return (
    <section className="section" style={{ paddingTop: 18, paddingBottom: 18 }} aria-label="English Live Chat Room">
      <div className="container">
        <div
          className="card"
          style={{
            background: 'var(--white)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: 'clamp(18px, 3vw, 26px)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 18
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: '1 1 320px', minWidth: 0 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--cream)',
                border: '1px solid var(--border)',
                color: 'var(--navy)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0
              }}
            >
              <MessageCircle size={22} />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--amber-hover)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
                {copy.chatBannerBadge || 'Live English Chat Room'}
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: 'clamp(1.18rem, 2.2vw, 1.48rem)', color: 'var(--navy)', lineHeight: 1.3 }}>
                {copy.chatBannerTitle || 'Practice English Live with Other Learners'}
              </h2>
              <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.91rem', lineHeight: 1.55, maxWidth: 560 }}>
                {copy.chatBannerDesc ||
                  'Join with a quick Guest ID to chat in English, get gentle grammar hints below messages, and send voice notes — no password required.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary ac-banner-cta"
            onClick={onOpenChat}
            style={{ flexShrink: 0 }}
          >
            <span>{copy.chatBannerBtn || 'Enter English Room'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
