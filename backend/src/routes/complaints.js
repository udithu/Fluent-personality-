import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Simple per-IP rate limiter for anonymous complaints (max 5 per 10 mins)
const recentSubmissions = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd && typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}

router.post('/', async (req, res) => {
  try {
    const { category = 'General', message = '', website = '' } = req.body || {};
    // Honeypot spam trap
    if (String(website || '').trim()) {
      return res.status(201).json({
        message: 'Thank you. Your anonymous concern has been received and our team will resolve it.'
      });
    }

    const cleanMessage = String(message || '').trim();
    if (!cleanMessage || cleanMessage.length < 5) {
      return res.status(400).json({ error: 'Please write at least a brief message describing your concern.' });
    }
    if (cleanMessage.length > 2000) {
      return res.status(400).json({ error: 'Message is too long (max 2000 characters).' });
    }

    const ip = getClientIp(req);
    const now = Date.now();
    const hits = (recentSubmissions.get(ip) || []).filter((ts) => now - ts < 10 * 60 * 1000);
    if (hits.length >= 5) {
      return res.status(429).json({ error: 'Too many submissions recently. Please wait a few minutes and try again.' });
    }
    hits.push(now);
    recentSubmissions.set(ip, hits);

    const cleanCategory = String(category || 'General').trim().slice(0, 100) || 'General';
    const { lastInsertRowid } = await runSql(
      `INSERT INTO anonymous_complaints (category, message, status) VALUES (?, ?, 'Open')`,
      [cleanCategory, cleanMessage]
    );
    const created = await queryOne('SELECT * FROM anonymous_complaints WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({
      complaint: created,
      message: 'Thank you for speaking up. Your anonymous concern has been safely submitted — our team will review and solve it.'
    });
  } catch (err) {
    console.error('Submit anonymous complaint error:', err);
    res.status(500).json({ error: 'Failed to submit complaint.' });
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const complaints = await queryAll('SELECT * FROM anonymous_complaints ORDER BY id DESC');
    res.json({ complaints });
  } catch (err) {
    console.error('Get complaints error:', err);
    res.status(500).json({ error: 'Failed to load complaints.' });
  }
});

router.put('/:id/close', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM anonymous_complaints WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const nextStatus = req.body?.status === 'Open' ? 'Open' : 'Closed';
    if (nextStatus === 'Closed') {
      await runSql(
        'UPDATE anonymous_complaints SET status = ?, closed_at = NOW(), closed_by = ? WHERE id = ?',
        ['Closed', req.user?.email || req.user?.name || 'Admin', id]
      );
    } else {
      await runSql(
        'UPDATE anonymous_complaints SET status = ?, closed_at = NULL, closed_by = ? WHERE id = ?',
        ['Open', '', id]
      );
    }
    const updated = await queryOne('SELECT * FROM anonymous_complaints WHERE id = ?', [id]);
    res.json({ complaint: updated });
  } catch (err) {
    console.error('Close complaint error:', err);
    res.status(500).json({ error: 'Failed to update complaint status.' });
  }
});

router.put('/:id/reply', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM anonymous_complaints WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const cleanReply = String(req.body?.reply || '').trim();
    if (!cleanReply) {
      return res.status(400).json({ error: 'Reply message cannot be empty.' });
    }
    const repliedBy = req.user?.email || req.user?.name || 'Admin';
    await runSql(
      'UPDATE anonymous_complaints SET admin_reply = ?, replied_at = NOW(), replied_by = ? WHERE id = ?',
      [cleanReply, repliedBy, id]
    );
    const updated = await queryOne('SELECT * FROM anonymous_complaints WHERE id = ?', [id]);
    res.json({ complaint: updated });
  } catch (err) {
    console.error('Reply complaint error:', err);
    res.status(500).json({ error: 'Failed to save complaint reply.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM anonymous_complaints WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    await runSql('DELETE FROM anonymous_complaints WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete complaint error:', err);
    res.status(500).json({ error: 'Failed to delete complaint.' });
  }
});

export default router;
