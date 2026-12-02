import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const categories = await queryAll('SELECT * FROM course_categories ORDER BY display_order ASC, id ASC');
    res.json({ categories });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Failed to load course categories.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, display_order = 1 } = req.body || {};
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Category name is required.' });
    }
    const dup = await queryOne('SELECT id FROM course_categories WHERE LOWER(name) = LOWER(?)', [cleanName]);
    if (dup) {
      return res.status(409).json({ error: 'Category already exists.' });
    }
    const { lastInsertRowid } = await runSql(
      'INSERT INTO course_categories (name, display_order) VALUES (?, ?)',
      [cleanName, Number(display_order || 1)]
    );
    const created = await queryOne('SELECT * FROM course_categories WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM course_categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found.' });
    }
    const { name, display_order } = req.body || {};
    const nextName = name !== undefined ? String(name).trim() : existing.name;
    if (!nextName) {
      return res.status(400).json({ error: 'Category name cannot be empty.' });
    }
    await runSql('UPDATE course_categories SET name = ?, display_order = ? WHERE id = ?', [
      nextName,
      display_order !== undefined ? Number(display_order) : existing.display_order,
      id
    ]);
    if (nextName !== existing.name) {
      await runSql('UPDATE courses SET category = ? WHERE category = ?', [nextName, existing.name]);
    }
    const updated = await queryOne('SELECT * FROM course_categories WHERE id = ?', [id]);
    res.json({ category: updated });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: 'Failed to update category.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM course_categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found.' });
    }
    await runSql(
      `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
       VALUES ('course_category', ?, ?, ?, '[]')`,
      [existing.id, existing.name, JSON.stringify(existing)]
    );
    await runSql('DELETE FROM course_categories WHERE id = ?', [id]);
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

export default router;
