import React from 'react';
import { ArrowRight, MessageSquareWarning } from 'lucide-react';

export default function AnonymousComplaintSection({ copy, onOpenComplaint }) {
  return (
    <section
      className="section"
      id="anonymous-complaint"
      style={{ paddingTop: 16, paddingBottom: 12 }}
      aria-label="Anonymous Complaint and Concern Box"
    >
      <div className="container">
        <div
          className="card"
          style={{
            border: '1px solid var(--border)',
            borderLeft: '4px solid var(--amber)',
            padding: '18px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14
          }}
        >
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <h2 style={{ margin: '0 0 4px', fontSize: 'clamp(1.08rem, 2.2vw, 1.28rem)', color: 'var(--navy)' }}>
              {copy?.complaintBannerTitle || 'Raise an Anonymous Complaint'}
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--slate)', lineHeight: 1.45 }}>
              {copy?.complaintBannerDesc ||
                'No login or name required — share any issue confidentially and our team will resolve it.'}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-navy btn-sm ac-banner-cta"
            onClick={onOpenComplaint}
            style={{ flexShrink: 0 }}
          >
            <MessageSquareWarning size={15} />
            <span>{copy?.complaintBannerBtn || 'Anonymous Complaint'}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
