import React from 'react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';

export default function AnonymousComplaintSection({ copy = {}, onOpenComplaint }) {
  return (
    <section
      className="section"
      id="anonymous-complaint"
      style={{ paddingTop: 14, paddingBottom: 14 }}
      aria-label="Anonymous Complaint and Concern Box"
    >
      <div className="container">
        <div className="ac-compact-card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: '1 1 280px', minWidth: 0 }}>
            <div className="ac-compact-icon" aria-hidden="true">
              <ShieldCheck size={22} />
            </div>

            <div style={{ minWidth: 0 }}>
              <div className="ac-compact-eyebrow">
                <Lock size={11} />
                <span>{copy.complaintBadge || '100% Anonymous • No Login'}</span>
              </div>
              <h2 className="ac-compact-title">
                {copy.complaintCardTitle || 'Have a Complaint or Issue? Share Safely'}
              </h2>
              <p className="ac-compact-desc">
                {copy.complaintCardDesc ||
                  'No name or login required — send any class, mentor, or website concern directly to our team.'}
              </p>
            </div>
          </div>

          <button type="button" className="ac-compact-btn" onClick={onOpenComplaint}>
            <span>{copy.complaintCardBtn || 'Raise Complaint'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
