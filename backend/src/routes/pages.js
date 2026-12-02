import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const pages = await queryAll('SELECT * FROM site_pages ORDER BY id ASC');
    res.json({ pages });
  } catch (err) {
    console.error('Get pages error:', err);
    res.status(500).json({ error: 'Failed to load site pages.' });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const page = await queryOne('SELECT * FROM site_pages WHERE slug = ?', [slug]);
    if (!page) {
      return res.status(404).json({ error: 'Page not found.' });
    }
    res.json({ page });
  } catch (err) {
    console.error('Get page detail error:', err);
    res.status(500).json({ error: 'Failed to load page.' });
  }
});

router.put('/:slug', requireAuth, requireAdmin, async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!['about', 'privacy-policy', 'cookie-policy'].includes(slug)) {
      return res.status(400).json({ error: 'Invalid page slug.' });
    }
    const { title, subtitle = '', content } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Page title is required.' });
    }
    if (!content || !String(content).trim()) {
      return res.status(400).json({ error: 'Page content is required.' });
    }

    const updatedBy = req.user?.email || req.user?.name || 'Admin';
    await runSql(
      `INSERT INTO site_pages (slug, title, subtitle, content, last_updated_at, updated_by)
       VALUES (?, ?, ?, ?, NOW(), ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         subtitle = VALUES(subtitle),
         content = VALUES(content),
         last_updated_at = NOW(),
         updated_by = VALUES(updated_by)`,
      [slug, String(title).trim(), String(subtitle || '').trim(), String(content).trim(), updatedBy]
    );

    const updated = await queryOne('SELECT * FROM site_pages WHERE slug = ?', [slug]);
    res.json({ page: updated });
  } catch (err) {
    console.error('Update page error:', err);
    res.status(500).json({ error: 'Failed to update page.' });
  }
});

export default router;
