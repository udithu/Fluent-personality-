import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function safeJsonParse(str, fallback = []) {
  try {
    return JSON.parse(str || '[]');
  } catch {
    return fallback;
  }
}

function parseBooleanFlag(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  }
  return Boolean(value);
}

function formatCourse(row) {
  if (!row) return null;
  const price = Number(row.price_inr || 0);
  const links = safeJsonParse(row.course_links_json, []);
  const primaryLink = row.course_link || (links[0]?.url || '');
  const primaryLabel = row.course_link_label || (links[0]?.label || 'Open Course / Join Class');
  const mergedLinks =
    links.length > 0
      ? links
      : primaryLink
      ? [{ label: primaryLabel, url: primaryLink }]
      : [];
  const isComingSoon = parseBooleanFlag(row.is_coming_soon, false);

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
    is_free: parseBooleanFlag(row.is_free, false) || price === 0,
    course_link: primaryLink,
    course_link_label: primaryLabel,
    course_links: mergedLinks,
    course_images: safeJsonParse(row.course_images_json, []),
    course_videos: safeJsonParse(row.course_videos_json, []),
    badge: row.badge,
    short_desc: row.short_desc,
    short_desc_hi: row.short_desc_hi,
    highlights: safeJsonParse(row.highlights_json, []),
    syllabus: safeJsonParse(row.syllabus_json, []),
    outcomes: safeJsonParse(row.outcomes_json, []),
    is_featured: parseBooleanFlag(row.is_featured, false),
    is_coming_soon: isComingSoon,
    isComingSoon,
    created_at: row.created_at
  };
}

router.get('/', async (req, res) => {
  try {
    const { category, search, pricing } = req.query;
    let rows = await queryAll('SELECT * FROM courses ORDER BY is_featured DESC, id ASC');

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

router.get('/:id', async (req, res) => {
  try {
    const param = req.params.id;
    const isNumeric = /^\d+$/.test(param);
    const row = isNumeric
      ? await queryOne('SELECT * FROM courses WHERE id = ?', [Number(param)])
      : await queryOne('SELECT * FROM courses WHERE slug = ?', [param]);

    if (!row) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    res.json({ course: formatCourse(row) });
  } catch (err) {
    console.error('Get course detail error:', err);
    res.status(500).json({ error: 'Failed to load course details.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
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
      course_links = [],
      course_images = [],
      course_videos = [],
      badge = '',
      short_desc,
      short_desc_hi = '',
      highlights = [],
      syllabus = [],
      outcomes = [],
      is_featured = false,
      is_coming_soon,
      isComingSoon
    } = req.body || {};

    if (!title || !category || !level || !duration || !short_desc) {
      return res.status(400).json({ error: 'Missing required course fields.' });
    }

    const finalFree = parseBooleanFlag(is_free, false) || Number(price_inr) === 0;
    const finalFeatured = parseBooleanFlag(is_featured, false);
    const finalComingSoon = parseBooleanFlag(is_coming_soon !== undefined ? is_coming_soon : isComingSoon, false);
    const finalPrice = finalFree ? 0 : Number(price_inr);
    const cleanLinks = Array.isArray(course_links)
      ? course_links.filter((l) => l && String(l.url || '').trim()).map((l) => ({
          label: String(l.label || 'Open Resource').trim(),
          url: String(l.url || '').trim()
        }))
      : [];
    const firstLink = String(course_link || cleanLinks[0]?.url || '').trim();
    const firstLabel = String(course_link_label || cleanLinks[0]?.label || 'Open Course / Join Class').trim();
    const finalLinks = cleanLinks.length > 0 ? cleanLinks : firstLink ? [{ label: firstLabel, url: firstLink }] : [];
    const cleanImages = Array.isArray(course_images)
      ? course_images.filter((i) => i && String(i.url || '').trim()).map((i) => ({
          url: String(i.url || '').trim(),
          caption: String(i.caption || '').trim()
        }))
      : [];
    const cleanVideos = Array.isArray(course_videos)
      ? course_videos.filter((v) => v && String(v.url || '').trim()).map((v) => ({
          url: String(v.url || '').trim(),
          title: String(v.title || 'Course Video').trim()
        }))
      : [];

    const finalSlug =
      slug ||
      String(title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

    const { lastInsertRowid } = await runSql(
      `INSERT INTO courses (
        slug, title, title_hi, category, level, duration, price_inr, original_price_inr,
        is_free, course_link, course_link_label, course_links_json, course_images_json, course_videos_json,
        badge, short_desc, short_desc_hi, highlights_json, syllabus_json, outcomes_json,
        comparison_json, is_featured, is_coming_soon
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?)`,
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
        firstLink,
        firstLabel,
        JSON.stringify(finalLinks),
        JSON.stringify(cleanImages),
        JSON.stringify(cleanVideos),
        badge || (finalFree ? 'Free Course' : ''),
        short_desc,
        short_desc_hi,
        JSON.stringify(highlights),
        JSON.stringify(syllabus),
        JSON.stringify(outcomes),
        finalFeatured ? 1 : 0,
        finalComingSoon ? 1 : 0
      ]
    );

    const created = await queryOne('SELECT * FROM courses WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ course: formatCourse(created) });
  } catch (err) {
    console.error('Create course error:', err);
    res.status(500).json({ error: 'Failed to create course.' });
  }
});

async function updateCourseHandler(req, res) {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM courses WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    const body = req.body || {};
    const nextFree =
      body.is_free !== undefined
        ? parseBooleanFlag(body.is_free, Boolean(existing.is_free))
        : body.price_inr !== undefined
        ? Number(body.price_inr) === 0
        : parseBooleanFlag(existing.is_free, false);
    const nextPrice = nextFree
      ? 0
      : body.price_inr !== undefined
      ? Number(body.price_inr)
      : existing.price_inr;
    const hasComingSoon = body.is_coming_soon !== undefined || body.isComingSoon !== undefined;
    const rawComingSoon = body.is_coming_soon !== undefined ? body.is_coming_soon : body.isComingSoon;
    const nextComingSoon = hasComingSoon
      ? parseBooleanFlag(rawComingSoon, parseBooleanFlag(existing.is_coming_soon, false))
      : parseBooleanFlag(existing.is_coming_soon, false);
    const nextFeatured =
      body.is_featured !== undefined
        ? parseBooleanFlag(body.is_featured, parseBooleanFlag(existing.is_featured, false))
        : parseBooleanFlag(existing.is_featured, false);

    const nextLinksJson = Array.isArray(body.course_links)
      ? JSON.stringify(
          body.course_links
            .filter((l) => l && String(l.url || '').trim())
            .map((l) => ({ label: String(l.label || 'Open Resource').trim(), url: String(l.url || '').trim() }))
        )
      : existing.course_links_json || '[]';
    const nextImagesJson = Array.isArray(body.course_images)
      ? JSON.stringify(
          body.course_images
            .filter((i) => i && String(i.url || '').trim())
            .map((i) => ({ url: String(i.url || '').trim(), caption: String(i.caption || '').trim() }))
        )
      : existing.course_images_json || '[]';
    const nextVideosJson = Array.isArray(body.course_videos)
      ? JSON.stringify(
          body.course_videos
            .filter((v) => v && String(v.url || '').trim())
            .map((v) => ({ url: String(v.url || '').trim(), title: String(v.title || 'Course Video').trim() }))
        )
      : existing.course_videos_json || '[]';

    const parsedNextLinks = safeJsonParse(nextLinksJson, []);
    const nextPrimaryLink =
      body.course_link !== undefined
        ? String(body.course_link).trim()
        : parsedNextLinks[0]?.url || existing.course_link || '';
    const nextPrimaryLabel =
      body.course_link_label !== undefined
        ? String(body.course_link_label).trim()
        : parsedNextLinks[0]?.label || existing.course_link_label || 'Open Course / Join Class';

    await runSql(
      `UPDATE courses SET
        title = ?, title_hi = ?, category = ?, level = ?, duration = ?,
        price_inr = ?, original_price_inr = ?, is_free = ?, course_link = ?, course_link_label = ?,
        course_links_json = ?, course_images_json = ?, course_videos_json = ?,
        badge = ?, short_desc = ?, short_desc_hi = ?,
        highlights_json = ?, syllabus_json = ?, outcomes_json = ?, is_featured = ?, is_coming_soon = ?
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
        nextPrimaryLink,
        nextPrimaryLabel,
        nextLinksJson,
        nextImagesJson,
        nextVideosJson,
        body.badge ?? existing.badge,
        body.short_desc ?? existing.short_desc,
        body.short_desc_hi ?? existing.short_desc_hi,
        body.highlights ? JSON.stringify(body.highlights) : existing.highlights_json,
        body.syllabus ? JSON.stringify(body.syllabus) : existing.syllabus_json,
        body.outcomes ? JSON.stringify(body.outcomes) : existing.outcomes_json,
        nextFeatured ? 1 : 0,
        nextComingSoon ? 1 : 0,
        id
      ]
    );

    const updated = await queryOne('SELECT * FROM courses WHERE id = ?', [id]);
    res.json({ course: formatCourse(updated) });
  } catch (err) {
    console.error('Update course error:', err);
    res.status(500).json({ error: 'Failed to update course.' });
  }
}

router.put('/:id', requireAuth, requireAdmin, updateCourseHandler);
router.patch('/:id', requireAuth, requireAdmin, updateCourseHandler);

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM courses WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Course not found.' });
    }
    await runSql(
      `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
       VALUES ('course', ?, ?, ?, '[]')`,
      [existing.id, existing.title, JSON.stringify(existing)]
    );
    await runSql('DELETE FROM courses WHERE id = ?', [id]);
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete course error:', err);
    res.status(500).json({ error: 'Failed to delete course.' });
  }
});

export default router;
