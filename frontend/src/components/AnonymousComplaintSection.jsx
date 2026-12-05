import React from 'react';
import { ArrowRight, Lock, MessageSquareWarning, ShieldCheck } from 'lucide-react';

export default function AnonymousComplaintSection({ copy, onOpenComplaint }) {
  return (
    <section
      className="section"
      id="anonymous-complaint"
      style={{ paddingTop: 22, paddingBottom: 10 }}
      aria-label="Anonymous Complaint and Concern Box"
    >
      <div className="container">
        <div
          className="card animate-fade-up"
          style={{
            border: '1px solid var(--border)',
            borderLeft: '5px solid var(--amber)',
            background: 'var(--white)',
            padding: '20px 24px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Lock size={12} /> {copy?.complaintBadge || '100% Anonymous & Safe'}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={14} color="var(--emerald)" /> {copy?.complaintNoLogin || 'No login or name required'}
                </span>
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: 'clamp(1.12rem, 2.4vw, 1.38rem)', color: 'var(--navy)' }}>
                {copy?.complaintBannerTitle ||
                  'Facing any issue or concern? Raise it anonymously — our team will solve it.'}
              </h2>
              <p style={{ margin: 0, fontSize: '0.89rem', color: 'var(--slate)', lineHeight: 1.55 }}>
                {copy?.complaintBannerDesc ||
                  'Your voice matters to us. Share any class, mentor, course, or website concern anonymously and our leadership team will resolve it.'}
              </p>
            </div>

            <button
              type="button"
              className="btn btn-navy btn-sm"
              onClick={onOpenComplaint}
              style={{ flexShrink: 0 }}
            >
              <MessageSquareWarning size={16} />
              <span>{copy?.complaintBannerBtn || 'Open Anonymous Complaint Page'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
