import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const words = await queryAll('SELECT * FROM vocabulary ORDER BY LOWER(word) ASC, id ASC');
    res.json({ words });
  } catch (err) {
    console.error('Get vocabulary error:', err);
    res.status(500).json({ error: 'Failed to load vocabulary cards.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { word, pos, phonetic = '', meaning, example = '' } = req.body || {};
    if (!word || !pos || !meaning) {
      return res.status(400).json({ error: 'word, part of speech (pos), and meaning are required.' });
    }
    const { lastInsertRowid } = await runSql(
      'INSERT INTO vocabulary (word, pos, phonetic, meaning, example) VALUES (?, ?, ?, ?, ?)',
      [String(word).trim(), String(pos).trim(), String(phonetic).trim(), String(meaning).trim(), String(example).trim()]
    );
    const created = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ word: created });
  } catch (err) {
    console.error('Create vocabulary error:', err);
    res.status(500).json({ error: 'Failed to add vocabulary word (word may already exist).' });
  }
});

// Bulk import vocabulary words from Excel / CSV upload
router.post('/bulk', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rawList = Array.isArray(req.body?.words) ? req.body.words : [];
    if (rawList.length === 0) {
      return res.status(400).json({ error: 'No vocabulary rows found in uploaded file.' });
    }
    if (rawList.length > 1000) {
      return res.status(400).json({ error: 'Please upload up to 1,000 words per file.' });
    }

    const existingRows = await queryAll('SELECT LOWER(TRIM(word)) AS lw FROM vocabulary');
    const seen = new Set(existingRows.map((r) => r.lw).filter(Boolean));

    let inserted = 0;
    let skipped = 0;
    let invalid = 0;

    for (const item of rawList) {
      const word = String(item?.word || '').trim();
      const meaning = String(item?.meaning || '').trim();
      const pos = String(item?.pos || 'General').trim() || 'General';
      const phonetic = String(item?.phonetic || '').trim();
      const example = String(item?.example || '').trim();

      if (!word || !meaning) {
        invalid += 1;
        continue;
      }

      const key = word.toLowerCase();
      if (seen.has(key)) {
        skipped += 1;
        continue;
      }

      try {
        await runSql(
          'INSERT INTO vocabulary (word, pos, phonetic, meaning, example) VALUES (?, ?, ?, ?, ?)',
          [word.slice(0, 120), pos.slice(0, 60), phonetic.slice(0, 120), meaning, example]
        );
        seen.add(key);
        inserted += 1;
      } catch {
        skipped += 1;
      }
    }

    res.status(201).json({
      ok: true,
      inserted,
      skipped,
      invalid,
      totalReceived: rawList.length
    });
  } catch (err) {
    console.error('Bulk vocabulary import error:', err);
    res.status(500).json({ error: 'Failed to bulk import vocabulary words.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Vocabulary word not found.' });
    }
    const body = req.body || {};
    await runSql(
      'UPDATE vocabulary SET word = ?, pos = ?, phonetic = ?, meaning = ?, example = ? WHERE id = ?',
      [
        body.word ?? existing.word,
        body.pos ?? existing.pos,
        body.phonetic ?? existing.phonetic,
        body.meaning ?? existing.meaning,
        body.example ?? existing.example,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [id]);
    res.json({ word: updated });
  } catch (err) {
    console.error('Update vocabulary error:', err);
    res.status(500).json({ error: 'Failed to update vocabulary word.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [id]);
    if (existing) {
      await runSql(
        `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
         VALUES ('vocabulary', ?, ?, ?, '[]')`,
        [existing.id, existing.word, JSON.stringify(existing)]
      );
      await runSql('DELETE FROM vocabulary WHERE id = ?', [id]);
    }
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete vocabulary error:', err);
    res.status(500).json({ error: 'Failed to delete vocabulary word.' });
  }
});

export default router;
