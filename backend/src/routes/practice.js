import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const logs = await queryAll(
      'SELECT id, type, prompt, content, metrics_json, audio_data, created_at, deleted_at FROM practice_logs WHERE user_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 50',
      [req.user.id]
    );
    const trash = await queryAll(
      'SELECT id, type, prompt, content, metrics_json, audio_data, created_at, deleted_at FROM practice_logs WHERE user_id = ? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 50',
      [req.user.id]
    );
    const mapRow = (l) => ({
      ...l,
      metrics: JSON.parse(l.metrics_json || '{}')
    });
    res.json({
      logs: logs.map(mapRow),
      trash: trash.map(mapRow)
    });
  } catch (err) {
    console.error('Get practice logs error:', err);
    res.status(500).json({ error: 'Failed to load practice logs.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { type, prompt, content, metrics = {}, audioData = '' } = req.body || {};
    if (!type || !prompt || !content) {
      return res.status(400).json({ error: 'type, prompt, and content are required.' });
    }
    if (!['speaking', 'writing'].includes(type)) {
      return res.status(400).json({ error: 'type must be speaking or writing.' });
    }

    const { lastInsertRowid } = await runSql(
      `INSERT INTO practice_logs (user_id, type, prompt, content, metrics_json, audio_data)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, type, String(prompt), String(content), JSON.stringify(metrics), String(audioData || '')]
    );

    const created = await queryOne(
      'SELECT id, type, prompt, content, metrics_json, audio_data, created_at FROM practice_logs WHERE id = ?',
      [lastInsertRowid]
    );
    res.status(201).json({
      log: {
        ...created,
        metrics: JSON.parse(created.metrics_json || '{}')
      }
    });
  } catch (err) {
    console.error('Save practice log error:', err);
    res.status(500).json({ error: 'Failed to save practice session.' });
  }
});

// Soft-delete: move speaking/writing log to Recycle Bin
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne(
      'SELECT id FROM practice_logs WHERE id = ? AND user_id = ? AND deleted_at IS NULL',
      [id, req.user.id]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Practice log not found.' });
    }
    await runSql('UPDATE practice_logs SET deleted_at = NOW() WHERE id = ? AND user_id = ?', [
      id,
      req.user.id
    ]);
    res.json({ ok: true, movedToRecycleBin: true, id });
  } catch (err) {
    console.error('Move practice log to recycle bin error:', err);
    res.status(500).json({ error: 'Failed to move item to Recycle Bin.' });
  }
});

// Restore from Recycle Bin
router.post('/:id/restore', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne(
      'SELECT id FROM practice_logs WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL',
      [id, req.user.id]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Recycle Bin item not found.' });
    }
    await runSql('UPDATE practice_logs SET deleted_at = NULL WHERE id = ? AND user_id = ?', [
      id,
      req.user.id
    ]);
    res.json({ ok: true, restored: true, id });
  } catch (err) {
    console.error('Restore practice log error:', err);
    res.status(500).json({ error: 'Failed to restore item from Recycle Bin.' });
  }
});

// Permanent delete from Recycle Bin
router.delete('/:id/permanent', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne(
      'SELECT id FROM practice_logs WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Practice log not found.' });
    }
    await runSql('DELETE FROM practice_logs WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ ok: true, permanentlyDeleted: true, id });
  } catch (err) {
    console.error('Permanent delete practice log error:', err);
    res.status(500).json({ error: 'Failed to permanently delete item.' });
  }
});

export default router;
