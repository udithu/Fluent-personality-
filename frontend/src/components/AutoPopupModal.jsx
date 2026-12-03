import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock, X } from 'lucide-react';

export default function AutoPopupModal({ settings, onNavigate }) {
  const enabled = Boolean(settings.popup_enabled && (settings.popup_image || settings.popup_title));
  const durationSec = Math.max(2, Number(settings.popup_duration_seconds || 5));

  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(durationSec);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }

    try {
      if (sessionStorage.getItem('fp_popup_dismissed') === '1') {
        setVisible(false);
        return;
      }
    } catch {
      // ignore storage access errors
    }

    const showTimer = setTimeout(() => {
      setVisible(true);
      setClosing(false);
      setSecondsLeft(durationSec);
    }, 350);

    const fadeTimer = setTimeout(() => {
      setClosing(true);
    }, Math.max(500, durationSec * 1000 - 250));

    const hideTimer = setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem('fp_popup_dismissed', '1');
      } catch {
        // ignore
      }
    }, durationSec * 1000 + 350);

    const tick = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
      clearInterval(tick);
    };
  }, [enabled, settings.popup_image, settings.popup_title, durationSec]);

  if (!visible || !enabled) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem('fp_popup_dismissed', '1');
    } catch {
      // ignore
    }
    setClosing(true);
    setTimeout(() => setVisible(false), 180);
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        opacity: closing ? 0 : 1,
        transition: 'opacity 0.25s ease',
        zIndex: 95,
        padding: 12
      }}
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label={settings.popup_title || 'Featured Announcement'}
    >
      <div
        className="modal-card animate-fade-up"
        style={{
          maxWidth: 500,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 0,
          position: 'relative',
          transform: closing ? 'scale(0.97)' : 'scale(1)',
          transition: 'transform 0.25s ease, opacity 0.25s ease'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            zIndex: 5,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <span
            style={{
              background: 'rgba(11, 37, 69, 0.88)',
              color: '#FCD34D',
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: '0.74rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Clock size={12} /> {secondsLeft}s
          </span>
          <button
            type="button"
            onClick={dismiss}
            className="btn btn-sm"
            style={{
              background: 'var(--white)',
              color: 'var(--navy)',
              borderRadius: 999,
              padding: '5px 11px',
              fontSize: '0.78rem',
              boxShadow: 'var(--shadow-sm)'
            }}
            aria-label="Close popup"
          >
            <X size={14} /> Hide
          </button>
        </div>

        {settings.popup_image && (
          <div style={{ height: 220, background: 'var(--navy)' }}>
            <img
              src={settings.popup_image}
              alt={settings.popup_title || 'Fluent Personality Offer'}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        <div style={{ padding: 22 }}>
          {settings.popup_title && (
            <h3 style={{ margin: '0 0 8px', fontSize: '1.35rem', color: 'var(--navy)' }}>
              {settings.popup_title}
            </h3>
          )}
          {settings.popup_caption && (
            <p style={{ margin: '0 0 18px', fontSize: '0.92rem', color: 'var(--slate)' }}>
              {settings.popup_caption}
            </p>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={dismiss}>
              Dismiss
            </button>
            {settings.popup_link && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (settings.popup_link.startsWith('/')) {
                    onNavigate(settings.popup_link);
                  } else {
                    window.open(settings.popup_link, '_blank', 'noopener,noreferrer');
                  }
                  dismiss();
                }}
              >
                <span>Explore Now</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
