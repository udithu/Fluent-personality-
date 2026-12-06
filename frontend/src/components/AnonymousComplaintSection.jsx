import React from 'react';
import { ArrowRight, CheckCircle2, Lock, MessageSquareWarning, ShieldCheck, UserX } from 'lucide-react';

export default function AnonymousComplaintSection({ copy, onOpenComplaint }) {
  return (
    <section
      className="section"
      id="anonymous-complaint"
      style={{ paddingTop: 14, paddingBottom: 14 }}
      aria-label="Anonymous Complaint and Concern Box"
    >
      <div className="container">
        <div className="ac-banner-card animate-fade-up">
          <div className="ac-banner-grid">
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: '#0B2545',
                    color: '#F59E0B',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    boxShadow: '0 6px 14px rgba(11, 37, 69, 0.18)'
                  }}
                >
                  <ShieldCheck size={24} />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Lock size={11} /> {copy?.complaintBadge || '100% Anonymous & Safe'}
                  </span>
                  <span className="badge badge-emerald">
                    {copy?.complaintNoLogin || 'No Name or Login Needed'}
                  </span>
                </div>
              </div>

              <h2 style={{ margin: '0 0 6px', fontSize: 'clamp(1.2rem, 2.5vw, 1.55rem)', color: 'var(--navy)', lineHeight: 1.25 }}>
                {copy?.complaintBannerTitle ||
                  'Koi bhi Problem ya Complaint? Bina Naam Bataye Share Karein'}
              </h2>

              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)', lineHeight: 1.55, maxWidth: 620 }}>
                {copy?.complaintBannerDesc ||
                  'Class, mentor, course ya website se judi koi bhi dikkat ho — bina apna naam ya number bataye seedhe hamari team ko bhejein. Hum use zaroor solve karenge.'}
              </p>

              <div className="ac-steps-row">
                <span className="ac-step-chip">
                  <UserX size={13} color="#D97706" /> 1. Identity 100% Hidden
                </span>
                <span className="ac-step-chip">
                  <MessageSquareWarning size={13} color="#0B2545" /> 2. Direct to Admin Team
                </span>
                <span className="ac-step-chip">
                  <CheckCircle2 size={13} color="#059669" /> 3. Guaranteed Action
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'stretch' }}>
              <button
                type="button"
                className="btn btn-navy ac-banner-cta"
                onClick={onOpenComplaint}
                style={{ padding: '13px 20px', borderRadius: 13, fontSize: '0.92rem' }}
              >
                <MessageSquareWarning size={17} />
                <span>{copy?.complaintBannerBtn || 'Raise Anonymous Complaint'}</span>
                <ArrowRight size={16} />
              </button>
              <span style={{ fontSize: '0.74rem', color: 'var(--slate)', textAlign: 'center', fontWeight: 600 }}>
                Takes 30 seconds • Completely confidential
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
