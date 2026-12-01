import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function formatSettings() {
  const rows = queryAll('SELECT key, value FROM site_settings');
  const raw = {};
  for (const r of rows) {
    raw[r.key] = r.value;
  }
  let socialLinks = [];
  try {
    socialLinks = JSON.parse(raw.social_links_json || '[]');
  } catch {
    socialLinks = [];
  }
  let heroHighlights = [];
  try {
    heroHighlights = JSON.parse(raw.hero_highlights_json || '[]');
  } catch {
    heroHighlights = [];
  }
  return {
    brand_name: raw.brand_name || 'Fluent Personality',
    tagline: raw.tagline || 'Think Better, Speak Better, Become Better.',
    logo_url: raw.logo_url || '/logo.jpg',
    trained_students_count: Number(raw.trained_students_count || 18500),
    announcement_active: raw.announcement_active === 'true',
    announcement_text: raw.announcement_text || '',
    announcement_cta_text: raw.announcement_cta_text || 'Explore Courses',
    announcement_cta_link: raw.announcement_cta_link || '/courses',
    popup_enabled: raw.popup_enabled === 'true',
    popup_image: raw.popup_image || '',
    popup_title: raw.popup_title || '',
    popup_caption: raw.popup_caption || '',
    popup_duration_seconds: Number(raw.popup_duration_seconds || 5),
    popup_link: raw.popup_link || '/courses',
    certificate_signature_text: raw.certificate_signature_text || 'Girish Pandey',
    certificate_signature_image: raw.certificate_signature_image || '',
    certificate_signatory_title: raw.certificate_signatory_title || 'Founder & Academic Director',
    hero_highlights: heroHighlights,
    social_links: socialLinks,
    payment_gateway: {
      provider: raw.payment_provider || 'razorpay',
      enabled: raw.payment_enabled !== 'false',
      sandbox_mode: raw.payment_sandbox_mode !== 'false',
      key_id: raw.payment_key_id || '',
      configured: Boolean(raw.payment_key_id && raw.payment_secret_key)
    }
  };
}

router.get('/', (req, res) => {
  res.json({ settings: formatSettings() });
});

router.put('/', requireAuth, requireAdmin, (req, res) => {
  try {
    const updates = req.body || {};
    const scalarKeys = [
      'brand_name',
      'tagline',
      'logo_url',
      'trained_students_count',
      'announcement_active',
      'announcement_text',
      'announcement_cta_text',
      'announcement_cta_link',
      'popup_enabled',
      'popup_image',
      'popup_title',
      'popup_caption',
      'popup_duration_seconds',
      'popup_link',
      'certificate_signature_text',
      'certificate_signature_image',
      'certificate_signatory_title'
    ];

    for (const key of scalarKeys) {
      if (updates[key] !== undefined) {
        const val = String(updates[key]);
        const existing = queryOne('SELECT key FROM site_settings WHERE key = ?', [key]);
        if (existing) {
          runSql('UPDATE site_settings SET value = ? WHERE key = ?', [val, key]);
        } else {
          runSql('INSERT INTO site_settings (key, value) VALUES (?, ?)', [key, val]);
        }
      }
    }

    if (Array.isArray(updates.social_links)) {
      const val = JSON.stringify(updates.social_links);
      const existing = queryOne('SELECT key FROM site_settings WHERE key = ?', ['social_links_json']);
      if (existing) {
        runSql('UPDATE site_settings SET value = ? WHERE key = ?', [val, 'social_links_json']);
      } else {
        runSql('INSERT INTO site_settings (key, value) VALUES (?, ?)', ['social_links_json', val]);
      }
    }

    if (Array.isArray(updates.hero_highlights)) {
      const val = JSON.stringify(updates.hero_highlights);
      const existing = queryOne('SELECT key FROM site_settings WHERE key = ?', ['hero_highlights_json']);
      if (existing) {
        runSql('UPDATE site_settings SET value = ? WHERE key = ?', [val, 'hero_highlights_json']);
      } else {
        runSql('INSERT INTO site_settings (key, value) VALUES (?, ?)', ['hero_highlights_json', val]);
      }
    }

    res.json({ settings: formatSettings() });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

export default router;
