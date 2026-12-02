import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const mentors = await queryAll('SELECT * FROM mentors ORDER BY display_order ASC, id ASC');
    res.json({ mentors });
  } catch (err) {
    console.error('Get mentors error:', err);
    res.status(500).json({ error: 'Failed to load mentors.' });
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
        body.photo_url ?? existing.photo_url,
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
