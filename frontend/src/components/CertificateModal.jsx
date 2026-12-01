import React from 'react';
import { Award, Printer, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function CertificateModal({ course, studentName, settings, onClose }) {
  if (!course) return null;

  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={20} color="var(--amber-hover)" /> Verified Certificate Preview
          </h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> Print / Save PDF
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="certificate-frame certificate-printable">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <BrandLogo logoUrl={settings.logo_url} brandName={settings.brand_name} height={60} />
          </div>

          <div style={{ textTransform: 'uppercase', letterSpacing: '0.18em', fontSize: '0.78rem', fontWeight: 800, color: 'var(--amber-hover)', marginBottom: 8 }}>
            Certificate of Completion
          </div>

          <p style={{ margin: '0 0 12px', color: 'var(--slate)', fontSize: '0.95rem' }}>
            This is proudly presented to
          </p>

          <h2 style={{ margin: '0 0 12px', fontSize: '2.3rem', color: 'var(--navy)' }}>
            {studentName || 'Fluent Learner'}
          </h2>

          <p style={{ margin: '0 auto 18px', maxWidth: 560, color: 'var(--slate)', fontSize: '0.95rem' }}>
            for successfully completing the structured curriculum, speaking & writing labs, and fluency milestones in
          </p>

          <h3 style={{ margin: '0 0 24px', fontSize: '1.45rem', color: 'var(--navy-secondary)' }}>
            {course.title}
          </h3>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>Issued On</div>
              <div style={{ fontWeight: 700 }}>{today}</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--amber-hover)', fontWeight: 800 }}>
                “{settings.tagline || 'Think Better, Speak Better, Become Better.'}”
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {settings.certificate_signature_image ? (
                <img
                  src={settings.certificate_signature_image}
                  alt="Authorized Signature"
                  style={{ maxHeight: 50, maxWidth: 160, objectFit: 'contain', marginLeft: 'auto', marginBottom: 4 }}
                />
              ) : (
                <div className="mentor-signature" style={{ fontSize: '1.85rem', color: '#0B2545' }}>
                  {settings.certificate_signature_text || 'Girish Pandey'}
                </div>
              )}
              <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>
                {settings.certificate_signatory_title || 'Founder & Academic Director'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
