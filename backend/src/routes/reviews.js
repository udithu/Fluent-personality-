import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Lightweight in-memory rate limit for public review submissions (max 5 per 15 mins per IP)
const submitBuckets = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 5;

function checkRateLimit(ip) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const recent = (submitBuckets.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    submitBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  submitBuckets.set(key, recent);
  return true;
}

function normalizeReview(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    role_or_course: row.role_or_course || '',
    rating: Math.max(1, Math.min(5, Number(row.rating || 5))),
    review_text: row.review_text || '',
    status: row.status === 'approved' ? 'approved' : 'pending',
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

// Public: list approved reviews + aggregate stats
router.get('/', async (req, res) => {
  try {
    const rows = await queryAll(
      "SELECT * FROM reviews WHERE status = 'approved' ORDER BY id DESC"
    );
    const reviews = rows.map(normalizeReview);
    const count = reviews.length;
    const avg =
      count > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
        : 0;
    res.json({
      reviews,
      stats: { count, averageRating: avg }
    });
  } catch (err) {
    console.error('Get approved reviews error:', err);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

// Public: submit a new review (always starts as pending approval)
router.post('/', async (req, res) => {
  try {
    const {
      name = '',
      role_or_course = '',
      rating = 5,
      review_text = '',
      website = '' // honeypot field for spam bots
    } = req.body || {};

    if (String(website || '').trim()) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }

    const clientIp =
      req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    if (!checkRateLimit(clientIp)) {
      return res.status(429).json({
        error: 'Too many review submissions. Please try again after a few minutes.'
      });
    }

    const cleanName = String(name || '').trim().slice(0, 120);
    const cleanRole = String(role_or_course || '').trim().slice(0, 150);
    const cleanText = String(review_text || '').trim().slice(0, 1500);
    const cleanRating = Math.round(Number(rating));

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    }
    if (!Number.isFinite(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      return res.status(400).json({ error: 'Please select a star rating between 1 and 5.' });
    }
    if (cleanText.length < 10) {
      return res.status(400).json({ error: 'Please write at least 10 characters in your review.' });
    }

    const { lastInsertRowid } = await runSql(
      `INSERT INTO reviews (name, role_or_course, rating, review_text, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [cleanName, cleanRole, cleanRating, cleanText]
    );

    const created = await queryOne('SELECT * FROM reviews WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({
      review: normalizeReview(created),
      message: 'Thank you! Your review has been submitted and will appear once approved by our team.'
    });
  } catch (err) {
    console.error('Submit review error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// Admin: list all reviews (pending + approved)
router.get('/manage', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = await queryAll(
      "SELECT * FROM reviews ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, id DESC"
    );
    res.json({ reviews: rows.map(normalizeReview) });
  } catch (err) {
    console.error('Admin get reviews error:', err);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

// Admin: update review details and/or approval status
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM reviews WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    const { name, role_or_course, rating, review_text, status } = req.body || {};
    const nextName = name !== undefined ? String(name).trim().slice(0, 120) : existing.name;
    const nextRole =
      role_or_course !== undefined ? String(role_or_course).trim().slice(0, 150) : existing.role_or_course;
    const nextRating =
      rating !== undefined
        ? Math.max(1, Math.min(5, Math.round(Number(rating) || existing.rating || 5)))
        : existing.rating;
    const nextText =
      review_text !== undefined ? String(review_text).trim().slice(0, 1500) : existing.review_text;
    const nextStatus =
      status !== undefined ? (status === 'approved' ? 'approved' : 'pending') : existing.status;

    if (!nextName || nextName.length < 2) {
      return res.status(400).json({ error: 'Reviewer name must be at least 2 characters.' });
    }
    if (!nextText || nextText.length < 5) {
      return res.status(400).json({ error: 'Review text cannot be empty.' });
    }

    await runSql(
      `UPDATE reviews
       SET name = ?, role_or_course = ?, rating = ?, review_text = ?, status = ?
       WHERE id = ?`,
      [nextName, nextRole, nextRating, nextText, nextStatus, id]
    );

    const updated = await queryOne('SELECT * FROM reviews WHERE id = ?', [id]);
    res.json({ review: normalizeReview(updated) });
  } catch (err) {
    console.error('Admin update review error:', err);
    res.status(500).json({ error: 'Failed to update review.' });
  }
});

// Admin: permanently delete a review
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM reviews WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Review not found.' });
    }
    await runSql('DELETE FROM reviews WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Admin delete review error:', err);
    res.status(500).json({ error: 'Failed to delete review.' });
  }
});

export default router;
