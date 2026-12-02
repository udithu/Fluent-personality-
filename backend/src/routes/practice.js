import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const logs = await queryAll(
      'SELECT id, type, prompt, content, metrics_json, audio_data, created_at FROM practice_logs WHERE user_id = ? ORDER BY id DESC LIMIT 30',
      [req.user.id]
    );
    res.json({
      logs: logs.map((l) => ({
        ...l,
        metrics: JSON.parse(l.metrics_json || '{}')
      }))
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

export default router;
