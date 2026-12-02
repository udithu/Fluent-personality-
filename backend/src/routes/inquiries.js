import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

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

    const created = await queryOne('SELECT * FROM inquiries WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({
      inquiry: created,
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

export default router;
