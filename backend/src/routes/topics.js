import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const topics = await queryAll('SELECT * FROM speaking_topics ORDER BY id ASC');
    res.json({ topics });
  } catch (err) {
    console.error('Get speaking topics error:', err);
    res.status(500).json({ error: 'Failed to load speaking topics.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { topic, category = 'General' } = req.body || {};
    if (!topic || !String(topic).trim()) {
      return res.status(400).json({ error: 'Topic text is required.' });
    }
    const { lastInsertRowid } = await runSql(
      'INSERT INTO speaking_topics (topic, category) VALUES (?, ?)',
      [String(topic).trim(), String(category || 'General').trim()]
    );
    const created = await queryOne('SELECT * FROM speaking_topics WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ topic: created });
  } catch (err) {
    console.error('Create speaking topic error:', err);
    res.status(500).json({ error: 'Failed to create speaking topic.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM speaking_topics WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Speaking topic not found.' });
    }
    const { topic, category } = req.body || {};
    await runSql('UPDATE speaking_topics SET topic = ?, category = ? WHERE id = ?', [
      topic !== undefined ? String(topic).trim() : existing.topic,
      category !== undefined ? String(category).trim() : existing.category,
      id
    ]);
    const updated = await queryOne('SELECT * FROM speaking_topics WHERE id = ?', [id]);
    res.json({ topic: updated });
  } catch (err) {
    console.error('Update speaking topic error:', err);
    res.status(500).json({ error: 'Failed to update speaking topic.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM speaking_topics WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Speaking topic not found.' });
    }
    await runSql(
      `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
       VALUES ('speaking_topic', ?, ?, ?, '[]')`,
      [existing.id, existing.topic, JSON.stringify(existing)]
    );
    await runSql('DELETE FROM speaking_topics WHERE id = ?', [id]);
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete speaking topic error:', err);
    res.status(500).json({ error: 'Failed to delete speaking topic.' });
  }
});

export default router;
