import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function formatCourse(row) {
  if (!row) return null;
  const price = Number(row.price_inr || 0);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    title_hi: row.title_hi,
    category: row.category,
    level: row.level,
    duration: row.duration,
    price_inr: price,
    original_price_inr: Number(row.original_price_inr || 0),
    is_free: Boolean(row.is_free) || price === 0,
    course_link: row.course_link || '',
    course_link_label: row.course_link_label || 'Open Course / Join Class',
    badge: row.badge,
    short_desc: row.short_desc,
    short_desc_hi: row.short_desc_hi,
    highlights: JSON.parse(row.highlights_json || '[]'),
    syllabus: JSON.parse(row.syllabus_json || '[]'),
    outcomes: JSON.parse(row.outcomes_json || '[]'),
    is_featured: Boolean(row.is_featured),
    created_at: row.created_at
  };
}

router.get('/', (req, res) => {
  try {
    const { category, search, pricing } = req.query;
    let rows = queryAll('SELECT * FROM courses ORDER BY is_featured DESC, id ASC');

    if (category && category !== 'All') {
      rows = rows.filter((r) => r.category.toLowerCase() === String(category).toLowerCase());
    }
    if (pricing === 'free') {
      rows = rows.filter((r) => r.is_free === 1 || r.price_inr === 0);
    } else if (pricing === 'paid') {
      rows = rows.filter((r) => r.is_free === 0 && r.price_inr > 0);
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.short_desc.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.highlights_json.toLowerCase().includes(q) ||
          r.syllabus_json.toLowerCase().includes(q)
      );
    }

    res.json({ courses: rows.map(formatCourse) });
  } catch (err) {
    console.error('Get courses error:', err);
    res.status(500).json({ error: 'Failed to load courses.' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const param = req.params.id;
    const isNumeric = /^\d+$/.test(param);
    const row = isNumeric
      ? queryOne('SELECT * FROM courses WHERE id = ?', [Number(param)])
      : queryOne('SELECT * FROM courses WHERE slug = ?', [param]);

    if (!row) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    res.json({ course: formatCourse(row) });
  } catch (err) {
    console.error('Get course detail error:', err);
    res.status(500).json({ error: 'Failed to load course details.' });
  }
});

router.post('/', requireAuth, requireAdmin, (req, res) => {
  try {
    const {
      slug,
      title,
      title_hi = '',
      category,
      level,
      duration,
      price_inr = 0,
      original_price_inr = 0,
      is_free = false,
      course_link = '',
      course_link_label = 'Open Course / Join Class',
      badge = '',
      short_desc,
      short_desc_hi = '',
      highlights = [],
      syllabus = [],
      outcomes = [],
      is_featured = false
    } = req.body || {};

    if (!title || !category || !level || !duration || !short_desc) {
      return res.status(400).json({ error: 'Missing required course fields.' });
    }

    const finalFree = Boolean(is_free) || Number(price_inr) === 0;
    const finalPrice = finalFree ? 0 : Number(price_inr);
    const finalSlug =
      slug ||
      String(title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

    const { lastInsertRowid } = runSql(
      `INSERT INTO courses (
        slug, title, title_hi, category, level, duration, price_inr, original_price_inr,
        is_free, course_link, course_link_label, badge, short_desc, short_desc_hi, highlights_json, syllabus_json, outcomes_json,
        comparison_json, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)`,
      [
        finalSlug,
        title,
        title_hi,
        category,
        level,
        duration,
        finalPrice,
        Number(original_price_inr || finalPrice),
        finalFree ? 1 : 0,
        String(course_link || '').trim(),
        String(course_link_label || 'Open Course / Join Class').trim(),
        badge || (finalFree ? 'Free Course' : ''),
        short_desc,
        short_desc_hi,
        JSON.stringify(highlights),
        JSON.stringify(syllabus),
        JSON.stringify(outcomes),
        is_featured ? 1 : 0
      ]
    );

    const created = queryOne('SELECT * FROM courses WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ course: formatCourse(created) });
  } catch (err) {
    console.error('Create course error:', err);
    res.status(500).json({ error: 'Failed to create course.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM courses WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    const body = req.body || {};
    const nextFree =
      body.is_free !== undefined
        ? Boolean(body.is_free)
        : body.price_inr !== undefined
        ? Number(body.price_inr) === 0
        : Boolean(existing.is_free);
    const nextPrice = nextFree
      ? 0
      : body.price_inr !== undefined
      ? Number(body.price_inr)
      : existing.price_inr;

    runSql(
      `UPDATE courses SET
        title = ?, title_hi = ?, category = ?, level = ?, duration = ?,
        price_inr = ?, original_price_inr = ?, is_free = ?, course_link = ?, course_link_label = ?, badge = ?, short_desc = ?, short_desc_hi = ?,
        highlights_json = ?, syllabus_json = ?, outcomes_json = ?, is_featured = ?
       WHERE id = ?`,
      [
        body.title ?? existing.title,
        body.title_hi ?? existing.title_hi,
        body.category ?? existing.category,
        body.level ?? existing.level,
        body.duration ?? existing.duration,
        nextPrice,
        body.original_price_inr !== undefined ? Number(body.original_price_inr) : existing.original_price_inr,
        nextFree ? 1 : 0,
        body.course_link !== undefined ? String(body.course_link).trim() : (existing.course_link || ''),
        body.course_link_label !== undefined ? String(body.course_link_label).trim() : (existing.course_link_label || 'Open Course / Join Class'),
        body.badge ?? existing.badge,
        body.short_desc ?? existing.short_desc,
        body.short_desc_hi ?? existing.short_desc_hi,
        body.highlights ? JSON.stringify(body.highlights) : existing.highlights_json,
        body.syllabus ? JSON.stringify(body.syllabus) : existing.syllabus_json,
        body.outcomes ? JSON.stringify(body.outcomes) : existing.outcomes_json,
        body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured,
        id
      ]
    );

    const updated = queryOne('SELECT * FROM courses WHERE id = ?', [id]);
    res.json({ course: formatCourse(updated) });
  } catch (err) {
    console.error('Update course error:', err);
    res.status(500).json({ error: 'Failed to update course.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = queryOne('SELECT id FROM courses WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    runSql('DELETE FROM courses WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete course error:', err);
    res.status(500).json({ error: 'Failed to delete course.' });
  }
});

export default router;
