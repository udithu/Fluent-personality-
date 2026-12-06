import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function FloatingWhatsApp({ settings, currentRoute, lang }) {
  if (settings?.whatsapp_float_enabled === false) return null;

  // Keep full-screen interactive apps and Admin Studio completely unobstructed
  if (currentRoute === '/chat' || currentRoute === '/speaking-partner' || currentRoute === '/admin') {
    return null;
  }

  const socialLinks = Array.isArray(settings?.social_links) ? settings.social_links : [];
  const waItem = socialLinks.find(
    (item) => item && item.enabled !== false && /whatsapp/i.test(String(item.platform || '')) && item.url
  );
  if (!waItem) return null;

  const baseUrl = String(waItem.url).trim();
  const prefill = encodeURIComponent(
    lang === 'hi'
      ? 'Namaste! Mujhe Fluent Personality ke courses aur free demo ke baare me jaankari chahiye.'
      : 'Hi! I would like to know more about Fluent Personality courses and a free demo.'
  );
  const href = baseUrl.includes('?') ? `${baseUrl}&text=${prefill}` : `${baseUrl}?text=${prefill}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp for Free Demo or Doubt"
      className="floating-whatsapp-btn"
    >
      <MessageCircle size={20} strokeWidth={2.3} />
      <span className="floating-whatsapp-label">
        {lang === 'hi' ? 'Free Demo / Doubt' : 'Ask / Free Demo'}
      </span>
    </a>
  );
}
