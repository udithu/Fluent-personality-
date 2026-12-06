import React from 'react';

function WhatsAppIcon({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <path
        fill="currentColor"
        d="M16.01 3C8.84 3 3 8.83 3 16c0 2.3.6 4.54 1.75 6.51L3 29l6.68-1.75A12.94 12.94 0 0 0 16.01 29C23.17 29 29 23.17 29 16S23.17 3 16.01 3Zm0 23.76c-2.02 0-4-.54-5.73-1.57l-.41-.24-3.96 1.04 1.06-3.86-.27-.43A10.7 10.7 0 0 1 5.25 16c0-5.93 4.83-10.75 10.76-10.75S26.75 10.07 26.75 16s-4.82 10.76-10.74 10.76Zm5.9-8.05c-.32-.16-1.91-.94-2.2-.1-.3.84-.54.11-.54.11s-.3-.1-.61.37c-.3.47-1.15 1.45-1.41 1.75-.26.3-.52.34-.84.18-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.9-1.79-2.22-.19-.32-.02-.49.14-.65.15-.14.32-.37.49-.56.16-.19.21-.32.32-.54.11-.22.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.69 0 1.58 1.16 3.11 1.32 3.33.16.22 2.28 3.48 5.52 4.88.77.33 1.37.53 1.84.68.77.24 1.48.21 2.04.13.62-.09 1.91-.78 2.18-1.53.27-.75.27-1.4.19-1.53-.08-.14-.3-.22-.62-.38Z"
      />
    </svg>
  );
}

function buildWhatsAppUrl(rawValue) {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}`;
}

export default function FloatingWhatsApp({ settings, currentRoute, lang }) {
  if (settings?.whatsapp_float_enabled === false) return null;

  // Keep full-screen interactive apps and Admin Studio completely unobstructed
  if (
    currentRoute === '/chat' ||
    currentRoute === '/speaking-partner' ||
    currentRoute === '/practice' ||
    currentRoute === '/admin'
  ) {
    return null;
  }

  let baseUrl = buildWhatsAppUrl(settings?.whatsapp_float_number);
  if (!baseUrl) {
    const socialLinks = Array.isArray(settings?.social_links) ? settings.social_links : [];
    const waItem = socialLinks.find(
      (item) => item && item.enabled !== false && /whatsapp/i.test(String(item.platform || '')) && item.url
    );
    baseUrl = waItem ? buildWhatsAppUrl(waItem.url) : '';
  }

  if (!baseUrl) return null;

  const customMsg = String(settings?.whatsapp_float_message || '').trim();
  const defaultMsg =
    lang === 'hi'
      ? 'Namaste! Mujhe Fluent Personality ke courses aur free demo ke baare me jaankari chahiye.'
      : 'Hi! I would like to know more about Fluent Personality courses and a free demo.';
  const prefill = encodeURIComponent(customMsg || defaultMsg);
  const href = baseUrl.includes('?') ? `${baseUrl}&text=${prefill}` : `${baseUrl}?text=${prefill}`;

  const customLabel = String(settings?.whatsapp_float_label || '').trim();
  const label = customLabel || (lang === 'hi' ? 'Free Demo / Doubt' : 'Chat on WhatsApp');

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="floating-whatsapp-btn"
    >
      <span className="floating-whatsapp-icon-wrap" aria-hidden="true">
        <span className="floating-whatsapp-pulse" />
        <WhatsAppIcon size={24} />
      </span>
      <span className="floating-whatsapp-label">{label}</span>
    </a>
  );
}
