import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const showAll = req.query.all === 'true';
    const rows = showAll
      ? await queryAll('SELECT * FROM filler_words ORDER BY id ASC')
      : await queryAll('SELECT * FROM filler_words WHERE is_active = 1 ORDER BY id ASC');
    res.json({
      fillerWords: rows.map((r) => ({
        id: r.id,
        word: r.word,
        is_active: Boolean(r.is_active),
        created_at: r.created_at
      }))
    });
  } catch (err) {
    console.error('Get filler words error:', err);
    res.status(500).json({ error: 'Failed to load filler words.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const raw = String(req.body?.word || '').trim().toLowerCase();
    if (!raw || raw.length > 120) {
      return res.status(400).json({ error: 'Please provide a valid filler word or phrase.' });
    }
    const existing = await queryOne('SELECT id FROM filler_words WHERE LOWER(word) = ?', [raw]);
    if (existing) {
      return res.status(409).json({ error: `"${raw}" already exists in filler words.` });
    }
    const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : 1;
    const { lastInsertRowid } = await runSql(
      'INSERT INTO filler_words (word, is_active) VALUES (?, ?)',
      [raw, isActive]
    );
    const created = await queryOne('SELECT * FROM filler_words WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({
      fillerWord: {
        id: created.id,
        word: created.word,
        is_active: Boolean(created.is_active),
        created_at: created.created_at
      }
    });
  } catch (err) {
    console.error('Create filler word error:', err);
    res.status(500).json({ error: 'Failed to add filler word.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM filler_words WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Filler word not found.' });
    }
    const nextWord =
      req.body?.word !== undefined ? String(req.body.word).trim().toLowerCase() : existing.word;
    if (!nextWord || nextWord.length > 120) {
      return res.status(400).json({ error: 'Filler word cannot be empty.' });
    }
    const nextActive =
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;

    const dup = await queryOne('SELECT id FROM filler_words WHERE LOWER(word) = ? AND id != ?', [
      nextWord,
      id
    ]);
    if (dup) {
      return res.status(409).json({ error: `"${nextWord}" already exists.` });
    }

    await runSql('UPDATE filler_words SET word = ?, is_active = ? WHERE id = ?', [
      nextWord,
      nextActive,
      id
    ]);
    const updated = await queryOne('SELECT * FROM filler_words WHERE id = ?', [id]);
    res.json({
      fillerWord: {
        id: updated.id,
        word: updated.word,
        is_active: Boolean(updated.is_active),
        created_at: updated.created_at
      }
    });
  } catch (err) {
    console.error('Update filler word error:', err);
    res.status(500).json({ error: 'Failed to update filler word.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM filler_words WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Filler word not found.' });
    }
    await runSql('DELETE FROM filler_words WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete filler word error:', err);
    res.status(500).json({ error: 'Failed to delete filler word.' });
  }
});

export default router;
