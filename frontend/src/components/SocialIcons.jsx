import React from 'react';
import { Facebook, Instagram, Linkedin, MessageCircle, Send, Youtube } from 'lucide-react';

const ICON_MAP = {
  YouTube: Youtube,
  Instagram: Instagram,
  WhatsApp: MessageCircle,
  LinkedIn: Linkedin,
  Facebook: Facebook,
  Telegram: Send
};

export default function SocialIcons({ socialLinks = [], variant = 'dark' }) {
  const active = (socialLinks || []).filter((s) => s.enabled && s.url);
  if (active.length === 0) return null;

  return (
    <div className="social-links-row" aria-label="Social media links">
      {active.map((s) => {
        const Icon = ICON_MAP[s.platform] || Send;
        return (
          <a
            key={s.platform}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`social-icon-btn ${variant === 'light' ? 'light' : ''}`}
            title={s.platform}
            aria-label={s.platform}
          >
            <Icon size={15} />
          </a>
        );
      })}
    </div>
  );
}
