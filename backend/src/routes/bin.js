import express from 'express';
import fs from 'fs';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function deleteFilesFromDisk(filePathsJson) {
  let paths = [];
  try {
    paths = JSON.parse(filePathsJson || '[]');
  } catch {
    paths = [];
  }
  let removedCount = 0;
  for (const p of paths) {
    if (p && typeof p === 'string' && fs.existsSync(p)) {
      try {
        fs.unlinkSync(p);
        removedCount += 1;
      } catch (err) {
        console.error(`Failed to delete file ${p}:`, err);
      }
    }
  }
  return removedCount;
}

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const items = await queryAll('SELECT * FROM bin_items ORDER BY id DESC');
    res.json({ items });
  } catch (err) {
    console.error('Get bin items error:', err);
    res.status(500).json({ error: 'Failed to load bin items.' });
  }
});

router.post('/:id/restore', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const item = await queryOne('SELECT * FROM bin_items WHERE id = ?', [id]);
    if (!item) {
      return res.status(404).json({ error: 'Bin item not found.' });
    }
    const payload = JSON.parse(item.payload_json || '{}');

    await withTransaction(async (tx) => {
      switch (item.item_type) {
        case 'course':
          await tx.runSql(
            `INSERT INTO courses (
              slug, title, title_hi, category, level, duration, price_inr, original_price_inr,
              is_free, course_link, course_link_label, course_links_json, course_images_json, course_videos_json,
              badge, short_desc, short_desc_hi, highlights_json, syllabus_json, outcomes_json, comparison_json, is_featured, is_coming_soon
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              `${payload.slug || 'restored-course'}-${Date.now().toString().slice(-3)}`,
              payload.title,
              payload.title_hi || '',
              payload.category || 'Spoken English',
              payload.level || 'All Levels',
              payload.duration || '4 Weeks',
              Number(payload.price_inr || 0),
              Number(payload.original_price_inr || 0),
              payload.is_free ? 1 : 0,
              payload.course_link || '',
              payload.course_link_label || 'Open Course / Join Class',
              payload.course_links_json || '[]',
              payload.course_images_json || '[]',
              payload.course_videos_json || '[]',
              payload.badge || '',
              payload.short_desc || '',
              payload.short_desc_hi || '',
              payload.highlights_json || '[]',
              payload.syllabus_json || '[]',
              payload.outcomes_json || '[]',
              payload.comparison_json || '{}',
              payload.is_featured ? 1 : 0,
              payload.is_coming_soon ? 1 : 0
            ]
          );
          break;
        case 'speaking_material':
          await tx.runSql(
            'INSERT INTO speaking_materials (heading, description, pdf_url, file_path) VALUES (?, ?, ?, ?)',
            [payload.heading, payload.description || '', payload.pdf_url, payload.file_path || '']
          );
          break;
        case 'speaking_topic':
          await tx.runSql('INSERT INTO speaking_topics (topic, category) VALUES (?, ?)', [
            payload.topic,
            payload.category || 'General'
          ]);
          break;
        case 'course_category':
          await tx.runSql('INSERT IGNORE INTO course_categories (name, display_order) VALUES (?, ?)', [
            payload.name,
            Number(payload.display_order || 1)
          ]);
          break;
        case 'quiz_question':
          await tx.runSql(
            'INSERT INTO quiz_questions (question, options_json, is_goal, display_order) VALUES (?, ?, ?, ?)',
            [payload.question, payload.options_json || '[]', payload.is_goal ? 1 : 0, Number(payload.display_order || 1)]
          );
          break;
        case 'vocabulary':
          await tx.runSql(
            'INSERT IGNORE INTO vocabulary (word, pos, phonetic, meaning, example) VALUES (?, ?, ?, ?, ?)',
            [payload.word, payload.pos || 'Noun', payload.phonetic || '', payload.meaning || '', payload.example || '']
          );
          break;
        case 'blog':
          await tx.runSql(
            `INSERT INTO blogs (title, slug, category, tags, cover_image, author, read_time, excerpt, content, is_published)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              payload.title,
              `${payload.slug || 'restored-post'}-${Date.now().toString().slice(-3)}`,
              payload.category || 'Spoken English',
              payload.tags || '',
              payload.cover_image || '',
              payload.author || 'Girish Pandey',
              payload.read_time || '4 min read',
              payload.excerpt || '',
              payload.content || '',
              payload.is_published !== undefined ? payload.is_published : 1
            ]
          );
          break;
        default:
          throw new Error(`Cannot restore unknown item type: ${item.item_type}`);
      }

      await tx.runSql('DELETE FROM bin_items WHERE id = ?', [id]);
    });
    res.json({ restored: true, id, item_type: item.item_type });
  } catch (err) {
    console.error('Restore bin item error:', err);
    res.status(500).json({ error: err.message || 'Failed to restore item from bin.' });
  }
});

router.delete('/clear', requireAuth, requireAdmin, async (req, res) => {
  try {
    const items = await queryAll('SELECT id, file_paths_json FROM bin_items');
    let filesDeleted = 0;
    for (const item of items) {
      filesDeleted += deleteFilesFromDisk(item.file_paths_json);
    }
    await runSql('DELETE FROM bin_items');
    res.json({ cleared: true, itemsDeleted: items.length, filesDeleted });
  } catch (err) {
    console.error('Clear bin error:', err);
    res.status(500).json({ error: 'Failed to clear bin.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const item = await queryOne('SELECT * FROM bin_items WHERE id = ?', [id]);
    if (!item) {
      return res.status(404).json({ error: 'Bin item not found.' });
    }
    const filesDeleted = deleteFilesFromDisk(item.file_paths_json);
    await runSql('DELETE FROM bin_items WHERE id = ?', [id]);
    res.json({ deleted: true, id, filesDeleted });
  } catch (err) {
    console.error('Permanent delete bin item error:', err);
    res.status(500).json({ error: 'Failed to permanently delete bin item.' });
  }
});

export default router;
