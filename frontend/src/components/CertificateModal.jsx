import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Printer, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function CertificateModal({ course, studentName, settings = {}, onClose }) {
  const certRef = useRef(null);
  const [printing, setPrinting] = useState(false);

  if (!course) return null;

  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const certId = `FP-${new Date().getFullYear()}-${String(course.id || 1).padStart(4, '0')}`;

  const handlePrintPdf = async () => {
    if (printing) return;
    setPrinting(true);
    try {
      // Wait for web fonts to finish loading
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      // Wait for all images inside the certificate to finish loading
      if (certRef.current) {
        const imgs = Array.from(certRef.current.querySelectorAll('img'));
        await Promise.all(
          imgs.map((img) => {
            if (img.complete && img.naturalWidth > 0) return Promise.resolve();
            return new Promise((resolve) => {
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              setTimeout(done, 2500);
            });
          })
        );
      }
      // Allow a frame for layout/paint to settle before opening print dialog
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.print();
    } finally {
      setPrinting(false);
    }
  };

  const modalContent = (
    <div className="modal-backdrop certificate-modal-backdrop" onClick={onClose}>
      <div
        className="modal-card certificate-modal-card"
        style={{ maxWidth: 860 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Verified Certificate Preview"
      >
        <div
          className="certificate-modal-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}
        >
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={20} color="var(--amber-hover)" /> Verified Certificate Preview
          </h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handlePrintPdf}
              disabled={printing}
            >
              <Printer size={15} /> {printing ? 'Preparing PDF...' : 'Print / Save PDF'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close certificate preview">
              <X size={20} />
            </button>
          </div>
        </div>

        <div ref={certRef} className="certificate-frame certificate-printable">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
            <BrandLogo logoUrl={settings.logo_url} brandName={settings.brand_name} height={60} />
          </div>

          <div
            style={{
              textTransform: 'uppercase',
              letterSpacing: '0.18em',
              fontSize: '0.78rem',
              fontWeight: 800,
              color: '#B45309',
              marginBottom: 8
            }}
          >
            Certificate of Completion
          </div>

          <p style={{ margin: '0 0 10px', color: '#475569', fontSize: '0.95rem' }}>
            This is proudly presented to
          </p>

          <h2
            className="certificate-learner-name"
            style={{
              margin: '0 0 12px',
              fontSize: '2.3rem',
              fontWeight: 800,
              color: '#0B2545',
              lineHeight: 1.2
            }}
          >
            {studentName || 'Fluent Learner'}
          </h2>

          <p style={{ margin: '0 auto 16px', maxWidth: 560, color: '#475569', fontSize: '0.95rem' }}>
            for successfully completing the structured curriculum, speaking &amp; writing labs, and fluency milestones in
          </p>

          <h3
            style={{
              margin: '0 0 22px',
              fontSize: '1.45rem',
              fontWeight: 700,
              color: '#1E3A5F'
            }}
          >
            {course.title}
          </h3>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 20,
              marginTop: 28,
              paddingTop: 18,
              borderTop: '1px solid #CBD5E1'
            }}
          >
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.76rem', color: '#475569' }}>Issued On</div>
              <div style={{ fontWeight: 700, color: '#0B2545' }}>{today}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>ID: {certId}</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: '#B45309', fontWeight: 800 }}>
                “{settings.tagline || 'Think Better, Speak Better, Become Better.'}”
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {settings.certificate_signature_image ? (
                <img
                  src={settings.certificate_signature_image}
                  alt="Authorized Signature"
                  style={{ maxHeight: 50, maxWidth: 160, objectFit: 'contain', marginLeft: 'auto', marginBottom: 4, display: 'block' }}
                />
              ) : (
                <div className="mentor-signature" style={{ fontSize: '1.85rem', color: '#0B2545' }}>
                  {settings.certificate_signature_text || 'Girish Pandey'}
                </div>
              )}
              <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                {settings.certificate_signatory_title || 'Founder & Academic Director'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
