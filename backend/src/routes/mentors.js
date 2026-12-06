import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const mentors = await queryAll(
      `SELECT id, name, role, experience_years, bio, signature_text, display_order,
        CASE
          WHEN photo_url LIKE 'data:image/%' THEN CONCAT('/api/mentors/', id, '/photo?v=', LENGTH(photo_url))
          ELSE photo_url
        END AS photo_url
       FROM mentors
       ORDER BY display_order ASC, id ASC`
    );
    res.json({ mentors });
  } catch (err) {
    console.error('Get mentors error:', err);
    res.status(500).json({ error: 'Failed to load mentors.' });
  }
});

// Stream stored base64 mentor portrait as cached binary image (keeps /api/mentors JSON tiny & fast!)
router.get('/:id/photo', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const row = await queryOne('SELECT photo_url FROM mentors WHERE id = ?', [id]);
    const raw = String(row?.photo_url || '');
    const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
    if (!match) {
      return res.status(404).type('text/plain').send('Mentor photo not found.');
    }
    const buf = Buffer.from(match[2], 'base64');
    res.setHeader('Content-Type', match[1]);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.send(buf);
  } catch (err) {
    console.error('Stream mentor photo error:', err);
    res.status(500).type('text/plain').send('Failed to load mentor photo.');
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      role,
      experience_years = 5,
      bio = '',
      signature_text,
      photo_url = '/mentors/girish.jpg',
      display_order = 10
    } = req.body || {};
    if (!name || !role) {
      return res.status(400).json({ error: 'Mentor name and role are required.' });
    }
    const { lastInsertRowid } = await runSql(
      `INSERT INTO mentors (name, role, experience_years, bio, signature_text, photo_url, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        String(name).trim(),
        String(role).trim(),
        Number(experience_years),
        String(bio),
        String(signature_text || name).trim(),
        String(photo_url || '/mentors/girish.jpg'),
        Number(display_order)
      ]
    );
    const created = await queryOne('SELECT * FROM mentors WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ mentor: created });
  } catch (err) {
    console.error('Create mentor error:', err);
    res.status(500).json({ error: 'Failed to create mentor.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM mentors WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Mentor not found.' });
    }
    const body = req.body || {};
    const nextPhotoUrl =
      body.photo_url === undefined || String(body.photo_url).startsWith(`/api/mentors/${id}/photo`)
        ? existing.photo_url
        : body.photo_url;
    await runSql(
      `UPDATE mentors SET
        name = ?, role = ?, experience_years = ?, bio = ?, signature_text = ?, photo_url = ?, display_order = ?
       WHERE id = ?`,
      [
        body.name ?? existing.name,
        body.role ?? existing.role,
        body.experience_years !== undefined ? Number(body.experience_years) : existing.experience_years,
        body.bio ?? existing.bio,
        body.signature_text ?? existing.signature_text,
        nextPhotoUrl,
        body.display_order !== undefined ? Number(body.display_order) : existing.display_order,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM mentors WHERE id = ?', [id]);
    res.json({ mentor: updated });
  } catch (err) {
    console.error('Update mentor error:', err);
    res.status(500).json({ error: 'Failed to update mentor.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM mentors WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Mentor not found.' });
    }
    await runSql('DELETE FROM mentors WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete mentor error:', err);
    res.status(500).json({ error: 'Failed to delete mentor.' });
  }
});

export default router;
