import React from 'react';
import { ArrowRight, MessageCircle, Mic, ShieldCheck, Sparkles, Users } from 'lucide-react';

export default function GhostChatBanner({ copy = {}, onOpenChat }) {
  return (
    <section className="section" style={{ paddingTop: 14, paddingBottom: 14 }} aria-label="English Live Chat Room">
      <div className="container">
        <div className="gc-banner-card">
          <div className="gc-banner-grid">
            {/* Left Content */}
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span className="sp-pill-green">
                  <Users size={12} /> {copy.chatBannerBadge || 'Live English Chat Room'}
                </span>
                <span className="sp-pill-gold">
                  <ShieldCheck size={12} /> Safe &amp; Free
                </span>
              </div>

              <h2 className="sp-banner-title">
                {copy.chatBannerTitle || 'Practice English Live with Real Learners'}
              </h2>

              <p className="sp-banner-desc" style={{ marginBottom: 14 }}>
                {copy.chatBannerDesc ||
                  'Bina password ke Guest ID se join karo aur real students ke saath English me chat karo — galti hone par message ke niche sahi English hint apne aap dikhta hai!'}
              </p>

              <div className="sp-feature-chips">
                <span className="sp-chip">
                  <Sparkles size={13} color="#34D399" /> Auto English Hint
                </span>
                <span className="sp-chip">
                  <Mic size={13} color="#F59E0B" /> Voice Notes &amp; Photos
                </span>
                <span className="sp-chip">
                  <MessageCircle size={13} color="#38BDF8" /> 1-on-1 Private DM
                </span>
              </div>
            </div>

            {/* Right Live Chat Preview + CTA */}
            <div className="gc-preview-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.73rem', color: '#A7F3D0', fontWeight: 700 }}>
                <span>● Live Room Preview</span>
                <span style={{ opacity: 0.75 }}>Zero History Saved</span>
              </div>

              <div className="gc-bubble-left">
                <div style={{ fontSize: '0.7rem', color: '#FDE68A', fontWeight: 800 }}>@Aarav</div>
                <div>i going to office today</div>
                <div style={{ fontSize: '0.72rem', fontStyle: 'italic', opacity: 0.65, marginTop: 3, borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: 3 }}>
                  ↳ I am going to the office today.
                </div>
              </div>

              <div className="gc-bubble-right">
                <div style={{ fontSize: '0.7rem', color: '#6EE7B7', fontWeight: 800 }}>@Priya</div>
                <div>Awesome! Good luck for your day 😊</div>
              </div>

              <button type="button" className="gc-cta-btn" onClick={onOpenChat}>
                <MessageCircle size={18} />
                <span>{copy.chatBannerBtn || 'Enter English Chat Room'}</span>
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
