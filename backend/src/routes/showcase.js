import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

export const videosRouter = express.Router();
export const galleryRouter = express.Router();

// Student Videos
videosRouter.get('/', async (req, res) => {
  const videos = await queryAll('SELECT * FROM student_videos ORDER BY id DESC');
  res.json({ videos });
});

videosRouter.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { student_name, title, course_name = '', video_url, caption = '' } = req.body || {};
    if (!student_name || !title || !video_url) {
      return res.status(400).json({ error: 'student_name, title, and video_url are required.' });
    }
    const { lastInsertRowid } = await runSql(
      `INSERT INTO student_videos (student_name, title, course_name, video_url, caption)
       VALUES (?, ?, ?, ?, ?)`,
      [student_name, title, course_name, video_url, caption]
    );
    const created = await queryOne('SELECT * FROM student_videos WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ video: created });
  } catch (err) {
    console.error('Add student video error:', err);
    res.status(500).json({ error: 'Failed to add student video.' });
  }
});

videosRouter.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM student_videos WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Student video not found.' });
    }
    const body = req.body || {};
    await runSql(
      `UPDATE student_videos SET student_name = ?, title = ?, course_name = ?, video_url = ?, caption = ? WHERE id = ?`,
      [
        body.student_name ?? existing.student_name,
        body.title ?? existing.title,
        body.course_name ?? existing.course_name,
        body.video_url ?? existing.video_url,
        body.caption ?? existing.caption,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM student_videos WHERE id = ?', [id]);
    res.json({ video: updated });
  } catch (err) {
    console.error('Update student video error:', err);
    res.status(500).json({ error: 'Failed to update student video.' });
  }
});

videosRouter.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  await runSql('DELETE FROM student_videos WHERE id = ?', [Number(req.params.id)]);
  res.json({ deleted: true });
});

// Homepage Photo Gallery
galleryRouter.get('/', async (req, res) => {
  const photos = await queryAll('SELECT * FROM gallery_photos ORDER BY id DESC');
  res.json({ photos });
});

galleryRouter.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, caption = '', tag = 'Live Sessions', image_url } = req.body || {};
    if (!title || !image_url) {
      return res.status(400).json({ error: 'title and image_url are required.' });
    }
    const { lastInsertRowid } = await runSql(
      `INSERT INTO gallery_photos (title, caption, tag, image_url)
       VALUES (?, ?, ?, ?)`,
      [title, caption, tag, image_url]
    );
    const created = await queryOne('SELECT * FROM gallery_photos WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ photo: created });
  } catch (err) {
    console.error('Add gallery photo error:', err);
    res.status(500).json({ error: 'Failed to add gallery photo.' });
  }
});

galleryRouter.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM gallery_photos WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Gallery photo not found.' });
    }
    const body = req.body || {};
    await runSql(
      `UPDATE gallery_photos SET title = ?, caption = ?, tag = ?, image_url = ? WHERE id = ?`,
      [
        body.title ?? existing.title,
        body.caption ?? existing.caption ?? '',
        body.tag ?? existing.tag ?? 'Live Sessions',
        body.image_url ?? existing.image_url,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM gallery_photos WHERE id = ?', [id]);
    res.json({ photo: updated });
  } catch (err) {
    console.error('Update gallery photo error:', err);
    res.status(500).json({ error: 'Failed to update gallery photo.' });
  }
});

galleryRouter.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  await runSql('DELETE FROM gallery_photos WHERE id = ?', [Number(req.params.id)]);
  res.json({ deleted: true });
});
