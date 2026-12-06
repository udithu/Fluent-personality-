import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

async function formatSettings() {
  const rows = await queryAll('SELECT `key`, `value` FROM site_settings');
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
    support_email: raw.support_email || 'support@fluentpersonality.com',
    inquiry_forward_email: raw.inquiry_forward_email || '',
    inquiry_forward_enabled: raw.inquiry_forward_enabled === 'true',
    challenge_30day_poster_enabled: raw.challenge_30day_poster_enabled !== 'false',
    challenge_30day_poster_title:
      raw.challenge_30day_poster_title || 'Congratulations to Our 30-Day Challenge Finishers!',
    challenge_30day_poster_message:
      raw.challenge_30day_poster_message ||
      'Every single day of practice builds unshakable confidence. Celebrating our dedicated learners who completed all 30 days!',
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
    ga_measurement_id: raw.ga_measurement_id || '',
    whatsapp_float_enabled: raw.whatsapp_float_enabled !== 'false',
    whatsapp_float_number: raw.whatsapp_float_number || '',
    whatsapp_float_label: raw.whatsapp_float_label || '',
    whatsapp_float_message: raw.whatsapp_float_message || '',
    hero_highlights: heroHighlights,
    social_links: socialLinks,
    payment_gateway: {
      provider: raw.payment_provider || 'razorpay',
      custom_label: raw.payment_custom_label || '',
      endpoint_url: raw.payment_endpoint_url || '',
      enabled: raw.payment_enabled !== 'false',
      sandbox_mode: raw.payment_sandbox_mode !== 'false',
      key_id: raw.payment_key_id || '',
      configured: Boolean(raw.payment_enabled !== 'false' && raw.payment_key_id && raw.payment_secret_key)
    }
  };
}

router.get('/', async (req, res) => {
  try {
    res.json({ settings: await formatSettings() });
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ error: 'Failed to load site settings.' });
  }
});

router.put('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const updates = req.body || {};
    const scalarKeys = [
      'brand_name',
      'tagline',
      'logo_url',
      'support_email',
      'inquiry_forward_email',
      'inquiry_forward_enabled',
      'challenge_30day_poster_enabled',
      'challenge_30day_poster_title',
      'challenge_30day_poster_message',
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
      'certificate_signatory_title',
      'ga_measurement_id',
      'whatsapp_float_enabled',
      'whatsapp_float_number',
      'whatsapp_float_label',
      'whatsapp_float_message'
    ];

    for (const key of scalarKeys) {
      if (updates[key] !== undefined) {
        const val = String(updates[key]);
        await runSql(
          'INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
          [key, val]
        );
      }
    }

    if (Array.isArray(updates.social_links)) {
      const val = JSON.stringify(updates.social_links);
      await runSql(
        'INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
        ['social_links_json', val]
      );
    }

    if (Array.isArray(updates.hero_highlights)) {
      const val = JSON.stringify(updates.hero_highlights);
      await runSql(
        'INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
        ['hero_highlights_json', val]
      );
    }

    res.json({ settings: await formatSettings() });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

export default router;
