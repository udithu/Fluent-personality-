import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function getEmailSettingsMap() {
  const rows = queryAll(
    "SELECT key, value FROM site_settings WHERE key IN ('email_enabled','smtp_host','smtp_port','smtp_user','smtp_pass','smtp_from')"
  );
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    email_enabled: map.email_enabled !== 'false',
    smtp_host: map.smtp_host || '',
    smtp_port: map.smtp_port || '587',
    smtp_user: map.smtp_user || '',
    smtp_pass: map.smtp_pass || '',
    smtp_from: map.smtp_from || 'Fluent Personality <no-reply@fluentpersonality.in>'
  };
}

function saveSetting(key, value) {
  const existing = queryOne('SELECT key FROM site_settings WHERE key = ?', [key]);
  if (existing) {
    runSql('UPDATE site_settings SET value = ? WHERE key = ?', [String(value), key]);
  } else {
    runSql('INSERT INTO site_settings (key, value) VALUES (?, ?)', [key, String(value)]);
  }
}

router.get('/', requireAuth, requireAdmin, (req, res) => {
  const logs = queryAll('SELECT * FROM email_logs ORDER BY id DESC LIMIT 20');
  res.json({ emailSettings: getEmailSettingsMap(), logs });
});

router.put('/', requireAuth, requireAdmin, (req, res) => {
  try {
    const {
      email_enabled = true,
      smtp_host = '',
      smtp_port = '587',
      smtp_user = '',
      smtp_pass = '',
      smtp_from = 'Fluent Personality <no-reply@fluentpersonality.in>'
    } = req.body || {};

    saveSetting('email_enabled', String(Boolean(email_enabled)));
    saveSetting('smtp_host', String(smtp_host).trim());
    saveSetting('smtp_port', String(smtp_port).trim() || '587');
    saveSetting('smtp_user', String(smtp_user).trim());
    saveSetting('smtp_pass', String(smtp_pass).trim());
    saveSetting('smtp_from', String(smtp_from).trim());

    res.json({ emailSettings: getEmailSettingsMap() });
  } catch (err) {
    console.error('Update email settings error:', err);
    res.status(500).json({ error: 'Failed to update email settings.' });
  }
});

export default router;
