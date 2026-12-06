import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { sendInquiryForwardEmail } from '../services/emailService.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const {
      inquiry_type = 'contact',
      name = '',
      email = '',
      phone,
      subject = '',
      course_interest = '',
      message = ''
    } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Name is required.' });
    }
    if (!phone || !String(phone).trim()) {
      return res.status(400).json({ error: 'Phone number is required.' });
    }

    const { lastInsertRowid } = await runSql(
      `INSERT INTO inquiries (inquiry_type, name, email, phone, subject, course_interest, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'New')`,
      [
        inquiry_type,
        String(name).trim(),
        String(email).trim(),
        String(phone).trim(),
        String(subject).trim(),
        String(course_interest).trim(),
        String(message).trim()
      ]
    );

    let created = await queryOne('SELECT * FROM inquiries WHERE id = ?', [lastInsertRowid]);

    // Auto-forward inquiry to Admin-configured forward email (falls back to contact_email / smtp_user unless disabled)
    let forwardResult = { sent: false, mode: 'disabled' };
    try {
      const cfgRows = await queryAll(
        "SELECT `key`, `value` FROM site_settings WHERE `key` IN ('inquiry_forward_enabled', 'inquiry_forward_email', 'contact_email', 'smtp_user')"
      );
      const cfg = {};
      for (const r of cfgRows) cfg[r.key] = r.value;
      const forwardEnabled = cfg.inquiry_forward_enabled !== 'false';
      const forwardTo = String(cfg.inquiry_forward_email || cfg.contact_email || cfg.smtp_user || '').trim();
      if (forwardEnabled && forwardTo) {
        forwardResult = await sendInquiryForwardEmail({ inquiry: created, forwardTo });
        const statusLabel = forwardResult.sent
          ? 'sent'
          : forwardResult.mode === 'smtp_not_configured'
          ? 'smtp_not_configured'
          : `failed: ${forwardResult.error || forwardResult.mode}`;
        await runSql('UPDATE inquiries SET forward_status = ?, forwarded_to = ? WHERE id = ?', [
          statusLabel.slice(0, 64),
          forwardTo.slice(0, 191),
          created.id
        ]);
        created = await queryOne('SELECT * FROM inquiries WHERE id = ?', [created.id]);
      }
    } catch (fwdErr) {
      console.error('Inquiry forward warning:', fwdErr);
    }

    res.status(201).json({
      inquiry: created,
      forwardNotification: forwardResult,
      message:
        inquiry_type === 'quick_join'
          ? 'Thank you! Our admission counselor will call you shortly to help you join your batch.'
          : 'Thank you for contacting Fluent Personality! We will get back to you shortly.'
    });
  } catch (err) {
    console.error('Submit inquiry error:', err);
    res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const inquiries = await queryAll('SELECT * FROM inquiries ORDER BY id DESC');
  res.json({ inquiries });
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const existing = await queryOne('SELECT * FROM inquiries WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }
    await runSql('UPDATE inquiries SET status = ? WHERE id = ?', [status || existing.status, id]);
    const updated = await queryOne('SELECT * FROM inquiries WHERE id = ?', [id]);
    res.json({ inquiry: updated });
  } catch (err) {
    console.error('Update inquiry error:', err);
    res.status(500).json({ error: 'Failed to update inquiry status.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM inquiries WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }
    await runSql('DELETE FROM inquiries WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete inquiry error:', err);
    res.status(500).json({ error: 'Failed to delete inquiry.' });
  }
});

export default router;
