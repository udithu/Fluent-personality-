import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

async function getEmailSettingsMap() {
  const rows = await queryAll(
    "SELECT `key`, `value` FROM site_settings WHERE `key` IN ('email_enabled','smtp_host','smtp_port','smtp_user','smtp_pass','smtp_from')"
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

async function saveSetting(key, value) {
  await runSql(
    'INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
    [key, String(value)]
  );
}

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const logs = await queryAll('SELECT * FROM email_logs ORDER BY id DESC LIMIT 20');
  res.json({ emailSettings: await getEmailSettingsMap(), logs });
});

router.put('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      email_enabled = true,
      smtp_host = '',
      smtp_port = '587',
      smtp_user = '',
      smtp_pass = '',
      smtp_from = 'Fluent Personality <no-reply@fluentpersonality.in>'
    } = req.body || {};

    await saveSetting('email_enabled', String(Boolean(email_enabled)));
    await saveSetting('smtp_host', String(smtp_host).trim());
    await saveSetting('smtp_port', String(smtp_port).trim() || '587');
    await saveSetting('smtp_user', String(smtp_user).trim());
    await saveSetting('smtp_pass', String(smtp_pass).trim());
    await saveSetting('smtp_from', String(smtp_from).trim());

    res.json({ emailSettings: await getEmailSettingsMap() });
  } catch (err) {
    console.error('Update email settings error:', err);
    res.status(500).json({ error: 'Failed to update email settings.' });
  }
});

export default router;
