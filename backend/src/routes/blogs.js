import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function normalizeBlog(p) {
  if (!p) return null;
  return {
    ...p,
    title_hi: p.title_hi || '',
    excerpt_hi: p.excerpt_hi || '',
    content_hi: p.content_hi || '',
    is_published: Boolean(p.is_published)
  };
}

async function ensureDefaultBlogCategories() {
  const existing = await queryAll('SELECT id FROM blog_categories LIMIT 1');
  if (existing.length === 0) {
    const existingBlogCats = await queryAll('SELECT DISTINCT category FROM blogs WHERE category IS NOT NULL AND category != ""');
    const defaults = [
      'Spoken English',
      'Grammar & Writing',
      'Confidence & Mindset',
      'Career & Interview',
      'Public Speaking',
      'General',
      ...existingBlogCats.map((r) => String(r.category || '').trim()).filter(Boolean)
    ];
    const unique = Array.from(new Set(defaults));
    for (let i = 0; i < unique.length; i += 1) {
      await runSql('INSERT IGNORE INTO blog_categories (name, display_order) VALUES (?, ?)', [unique[i], i + 1]);
    }
  }
}

router.get('/categories', async (req, res) => {
  try {
    await ensureDefaultBlogCategories();
    const rows = await queryAll('SELECT id, name, display_order FROM blog_categories ORDER BY display_order ASC, name ASC');
    res.json({ categories: rows });
  } catch (err) {
    console.error('Get blog categories error:', err);
    res.status(500).json({ error: 'Failed to load blog categories.' });
  }
});

router.post('/categories', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureDefaultBlogCategories();
    const name = String(req.body?.name || '').trim().slice(0, 120);
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    const dup = await queryOne('SELECT id FROM blog_categories WHERE LOWER(name) = LOWER(?)', [name]);
    if (dup) return res.status(409).json({ error: `Category "${name}" already exists.` });
    const { lastInsertRowid } = await runSql(
      'INSERT INTO blog_categories (name, display_order) VALUES (?, ?)',
      [name, Number(req.body?.display_order || 10)]
    );
    const created = await queryOne('SELECT id, name, display_order FROM blog_categories WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Create blog category error:', err);
    res.status(500).json({ error: 'Failed to add blog category.' });
  }
});

router.put('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM blog_categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    const nextName = String(req.body?.name || '').trim().slice(0, 120);
    if (!nextName) return res.status(400).json({ error: 'Category name is required.' });
    const dup = await queryOne('SELECT id FROM blog_categories WHERE LOWER(name) = LOWER(?) AND id != ?', [nextName, id]);
    if (dup) return res.status(409).json({ error: `Category "${nextName}" already exists.` });

    await runSql('UPDATE blog_categories SET name = ? WHERE id = ?', [nextName, id]);
    await runSql('UPDATE blogs SET category = ? WHERE category = ?', [nextName, existing.name]);
    const updated = await queryOne('SELECT id, name, display_order FROM blog_categories WHERE id = ?', [id]);
    res.json({ category: updated });
  } catch (err) {
    console.error('Update blog category error:', err);
    res.status(500).json({ error: 'Failed to update blog category.' });
  }
});

router.delete('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM blog_categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    if (existing.name.toLowerCase() === 'general') {
      return res.status(400).json({ error: 'Default "General" category cannot be deleted.' });
    }
    await runSql("UPDATE blogs SET category = 'General' WHERE category = ?", [existing.name]);
    await runSql('DELETE FROM blog_categories WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete blog category error:', err);
    res.status(500).json({ error: 'Failed to delete blog category.' });
  }
});

router.get('/', optionalAuth, async (req, res) => {
  try {
    const includeDrafts = req.query.all === 'true' && req.user?.role === 'admin';
    const posts = includeDrafts
      ? await queryAll('SELECT * FROM blogs ORDER BY id DESC')
      : await queryAll('SELECT * FROM blogs WHERE is_published = 1 ORDER BY id DESC');
    res.json({
      blogs: posts.map(normalizeBlog)
    });
  } catch (err) {
    console.error('Get blogs error:', err);
    res.status(500).json({ error: 'Failed to load blog posts.' });
  }
});

router.get('/:slugOrId', optionalAuth, async (req, res) => {
  try {
    const param = req.params.slugOrId;
    const isNumeric = /^\d+$/.test(param);
    const post = isNumeric
      ? await queryOne('SELECT * FROM blogs WHERE id = ?', [Number(param)])
      : await queryOne('SELECT * FROM blogs WHERE slug = ?', [param]);

    if (!post || (!post.is_published && req.user?.role !== 'admin')) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }
    res.json({ blog: normalizeBlog(post) });
  } catch (err) {
    console.error('Get blog detail error:', err);
    res.status(500).json({ error: 'Failed to load blog article.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      title_hi = '',
      slug,
      category = 'Spoken English',
      tags = '',
      cover_image = '',
      author = 'Girish Pandey',
      read_time = '4 min read',
      excerpt,
      excerpt_hi = '',
      content,
      content_hi = '',
      is_published = true
    } = req.body || {};

    if (!title || !excerpt || !content) {
      return res.status(400).json({ error: 'Title, excerpt, and content are required.' });
    }

    const finalSlug =
      (slug && String(slug).trim()) ||
      String(title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

    const { lastInsertRowid } = await runSql(
      `INSERT INTO blogs (title, title_hi, slug, category, tags, cover_image, author, read_time, excerpt, excerpt_hi, content, content_hi, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(title).trim(),
        String(title_hi || '').trim(),
        finalSlug,
        String(category).trim(),
        String(tags).trim(),
        String(cover_image).trim(),
        String(author).trim(),
        String(read_time).trim(),
        String(excerpt).trim(),
        String(excerpt_hi || '').trim(),
        String(content).trim(),
        String(content_hi || '').trim(),
        is_published ? 1 : 0
      ]
    );

    const created = await queryOne('SELECT * FROM blogs WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ blog: normalizeBlog(created) });
  } catch (err) {
    console.error('Create blog error:', err);
    res.status(500).json({ error: 'Failed to create blog post.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM blogs WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }
    const body = req.body || {};
    await runSql(
      `UPDATE blogs SET
        title = ?, title_hi = ?, slug = ?, category = ?, tags = ?, cover_image = ?, author = ?, read_time = ?,
        excerpt = ?, excerpt_hi = ?, content = ?, content_hi = ?, is_published = ?
       WHERE id = ?`,
      [
        body.title ?? existing.title,
        body.title_hi !== undefined ? String(body.title_hi || '').trim() : (existing.title_hi || ''),
        body.slug ?? existing.slug,
        body.category ?? existing.category,
        body.tags ?? existing.tags,
        body.cover_image ?? existing.cover_image,
        body.author ?? existing.author,
        body.read_time ?? existing.read_time,
        body.excerpt ?? existing.excerpt,
        body.excerpt_hi !== undefined ? String(body.excerpt_hi || '').trim() : (existing.excerpt_hi || ''),
        body.content ?? existing.content,
        body.content_hi !== undefined ? String(body.content_hi || '').trim() : (existing.content_hi || ''),
        body.is_published !== undefined ? (body.is_published ? 1 : 0) : existing.is_published,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM blogs WHERE id = ?', [id]);
    res.json({ blog: normalizeBlog(updated) });
  } catch (err) {
    console.error('Update blog error:', err);
    res.status(500).json({ error: 'Failed to update blog post.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM blogs WHERE id = ?', [id]);
    if (existing) {
      await runSql(
        `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
         VALUES ('blog', ?, ?, ?, '[]')`,
        [existing.id, existing.title, JSON.stringify(existing)]
      );
      await runSql('DELETE FROM blogs WHERE id = ?', [id]);
    }
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete blog error:', err);
    res.status(500).json({ error: 'Failed to delete blog post.' });
  }
});

export default router;
