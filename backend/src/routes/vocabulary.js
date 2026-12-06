import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function normalizeCardType(raw) {
  const t = String(raw || '').trim().toLowerCase();
  if (t === 'idiom' || t === 'idioms') return 'idiom';
  if (t === 'phrase' || t === 'phrases') return 'phrase';
  return 'vocabulary';
}

function defaultPosForType(cardType) {
  if (cardType === 'idiom') return 'Idiom';
  if (cardType === 'phrase') return 'Phrase';
  return 'General';
}

async function ensureDefaultVocabCategories() {
  const existing = await queryAll('SELECT id FROM vocabulary_categories LIMIT 1');
  if (existing.length === 0) {
    const defaults = [
      'Word Power Made Easy',
      'Daily Use',
      'Interview & Corporate',
      'Personality & Communication',
      'General'
    ];
    for (let i = 0; i < defaults.length; i += 1) {
      await runSql('INSERT IGNORE INTO vocabulary_categories (name, display_order) VALUES (?, ?)', [
        defaults[i],
        i + 1
      ]);
    }
  }
}

router.get('/categories', async (req, res) => {
  try {
    await ensureDefaultVocabCategories();
    const rows = await queryAll(
      'SELECT id, name, display_order FROM vocabulary_categories ORDER BY display_order ASC, name ASC'
    );
    res.json({ categories: rows });
  } catch (err) {
    console.error('Get vocabulary categories error:', err);
    res.status(500).json({ error: 'Failed to load vocabulary categories.' });
  }
});

router.post('/categories', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureDefaultVocabCategories();
    const name = String(req.body?.name || '').trim().slice(0, 120);
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    const dup = await queryOne('SELECT id FROM vocabulary_categories WHERE LOWER(name) = LOWER(?)', [name]);
    if (dup) return res.status(409).json({ error: `Category "${name}" already exists.` });
    const { lastInsertRowid } = await runSql(
      'INSERT INTO vocabulary_categories (name, display_order) VALUES (?, ?)',
      [name, Number(req.body?.display_order || 10)]
    );
    const created = await queryOne('SELECT id, name, display_order FROM vocabulary_categories WHERE id = ?', [
      lastInsertRowid
    ]);
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Create vocabulary category error:', err);
    res.status(500).json({ error: 'Failed to create vocabulary category.' });
  }
});

router.put('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id, name, display_order FROM vocabulary_categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    const nextName = String(req.body?.name ?? existing.name).trim().slice(0, 120);
    if (!nextName) return res.status(400).json({ error: 'Category name cannot be empty.' });
    const dup = await queryOne('SELECT id FROM vocabulary_categories WHERE LOWER(name) = LOWER(?) AND id != ?', [
      nextName,
      id
    ]);
    if (dup) return res.status(409).json({ error: `Category "${nextName}" already exists.` });

    await runSql('UPDATE vocabulary_categories SET name = ?, display_order = ? WHERE id = ?', [
      nextName,
      Number(req.body?.display_order ?? existing.display_order),
      id
    ]);
    if (existing.name !== nextName) {
      await runSql('UPDATE vocabulary SET category = ? WHERE category = ?', [nextName, existing.name]);
    }
    const updated = await queryOne('SELECT id, name, display_order FROM vocabulary_categories WHERE id = ?', [id]);
    res.json({ category: updated });
  } catch (err) {
    console.error('Update vocabulary category error:', err);
    res.status(500).json({ error: 'Failed to update vocabulary category.' });
  }
});

router.delete('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id, name FROM vocabulary_categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    await runSql("UPDATE vocabulary SET category = 'General' WHERE category = ?", [existing.name]);
    await runSql('DELETE FROM vocabulary_categories WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete vocabulary category error:', err);
    res.status(500).json({ error: 'Failed to delete vocabulary category.' });
  }
});

router.get('/', async (req, res) => {
  try {
    await ensureDefaultVocabCategories();
    const rawType = String(req.query?.type || '').trim().toLowerCase();
    let words;
    if (rawType && ['vocabulary', 'vocab', 'idiom', 'idioms', 'phrase', 'phrases'].includes(rawType)) {
      const cardType = normalizeCardType(rawType);
      words = await queryAll(
        'SELECT * FROM vocabulary WHERE card_type = ? ORDER BY LOWER(word) ASC, id ASC',
        [cardType]
      );
    } else {
      words = await queryAll('SELECT * FROM vocabulary ORDER BY LOWER(word) ASC, id ASC');
    }
    const categories = await queryAll(
      'SELECT id, name, display_order FROM vocabulary_categories ORDER BY display_order ASC, name ASC'
    );
    res.json({ words, categories });
  } catch (err) {
    console.error('Get vocabulary error:', err);
    res.status(500).json({ error: 'Failed to load vocabulary cards.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      word,
      pos,
      phonetic = '',
      meaning,
      meaning_hi = '',
      example = '',
      example_hi = '',
      category = 'General',
      card_type = 'vocabulary'
    } = req.body || {};
    const cleanType = normalizeCardType(card_type);
    const cleanPos = String(pos || defaultPosForType(cleanType)).trim() || defaultPosForType(cleanType);
    if (!word || (!meaning && !meaning_hi)) {
      return res.status(400).json({ error: 'Word/item and meaning are required.' });
    }
    const cleanCat = String(category || 'General').trim() || 'General';
    await runSql('INSERT IGNORE INTO vocabulary_categories (name, display_order) VALUES (?, 20)', [cleanCat]);

    const { lastInsertRowid } = await runSql(
      'INSERT INTO vocabulary (word, pos, phonetic, meaning, meaning_hi, example, example_hi, category, card_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        String(word).trim().slice(0, 128),
        cleanPos.slice(0, 64),
        String(phonetic).trim().slice(0, 128),
        String(meaning || meaning_hi || '').trim(),
        String(meaning_hi || '').trim(),
        String(example || '').trim(),
        String(example_hi || '').trim(),
        cleanCat.slice(0, 128),
        cleanType
      ]
    );
    const created = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ word: created });
  } catch (err) {
    console.error('Create vocabulary error:', err);
    res.status(500).json({ error: 'Failed to add card (item may already exist).' });
  }
});

// Bulk import vocabulary / idioms / phrases from Excel / CSV upload (inserts new & enriches existing with Hindi/Category!)
router.post('/bulk', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureDefaultVocabCategories();
    const rawList = Array.isArray(req.body?.words) ? req.body.words : [];
    const defaultCategory = String(req.body?.defaultCategory || 'General').trim() || 'General';
    const defaultCardType = normalizeCardType(req.body?.card_type || 'vocabulary');
    if (rawList.length === 0) {
      return res.status(400).json({ error: 'No rows found in uploaded file.' });
    }
    if (rawList.length > 1000) {
      return res.status(400).json({ error: 'Please upload up to 1,000 rows per file.' });
    }

    await runSql('INSERT IGNORE INTO vocabulary_categories (name, display_order) VALUES (?, 20)', [defaultCategory]);

    const existingRows = await queryAll('SELECT id, LOWER(TRIM(word)) AS lw FROM vocabulary');
    const existingMap = new Map(existingRows.map((r) => [r.lw, r.id]));

    let inserted = 0;
    let updated = 0;
    let invalid = 0;

    for (const item of rawList) {
      const cardType = item?.card_type ? normalizeCardType(item.card_type) : defaultCardType;
      const word = String(item?.word || '').trim();
      const meaning = String(item?.meaning || '').trim();
      const meaningHi = String(item?.meaning_hi || '').trim();
      const pos = String(item?.pos || defaultPosForType(cardType)).trim() || defaultPosForType(cardType);
      const phonetic = String(item?.phonetic || '').trim();
      const example = String(item?.example || '').trim();
      const exampleHi = String(item?.example_hi || '').trim();
      const cat = String(item?.category || defaultCategory).trim() || defaultCategory;

      if (!word || (!meaning && !meaningHi)) {
        invalid += 1;
        continue;
      }

      if (cat !== defaultCategory) {
        await runSql('INSERT IGNORE INTO vocabulary_categories (name, display_order) VALUES (?, 20)', [cat]);
      }

      const key = word.toLowerCase();
      const existingId = existingMap.get(key);

      if (existingId) {
        await runSql(
          'UPDATE vocabulary SET pos = ?, phonetic = ?, meaning = ?, meaning_hi = ?, example = ?, example_hi = ?, category = ?, card_type = ? WHERE id = ?',
          [
            pos.slice(0, 64),
            phonetic.slice(0, 128),
            meaning || meaningHi,
            meaningHi,
            example,
            exampleHi,
            cat.slice(0, 128),
            cardType,
            existingId
          ]
        );
        updated += 1;
      } else {
        try {
          const { lastInsertRowid } = await runSql(
            'INSERT INTO vocabulary (word, pos, phonetic, meaning, meaning_hi, example, example_hi, category, card_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
              word.slice(0, 128),
              pos.slice(0, 64),
              phonetic.slice(0, 128),
              meaning || meaningHi,
              meaningHi,
              example,
              exampleHi,
              cat.slice(0, 128),
              cardType
            ]
          );
          existingMap.set(key, lastInsertRowid);
          inserted += 1;
        } catch {
          invalid += 1;
        }
      }
    }

    res.status(201).json({
      ok: true,
      inserted,
      updated,
      skipped: 0,
      invalid,
      totalReceived: rawList.length
    });
  } catch (err) {
    console.error('Bulk vocabulary import error:', err);
    res.status(500).json({ error: 'Failed to bulk import cards.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Card not found.' });
    }
    const body = req.body || {};
    const nextCat = String(body.category ?? existing.category ?? 'General').trim() || 'General';
    const nextType = body.card_type ? normalizeCardType(body.card_type) : existing.card_type || 'vocabulary';
    await runSql('INSERT IGNORE INTO vocabulary_categories (name, display_order) VALUES (?, 20)', [nextCat]);

    await runSql(
      'UPDATE vocabulary SET word = ?, pos = ?, phonetic = ?, meaning = ?, meaning_hi = ?, example = ?, example_hi = ?, category = ?, card_type = ? WHERE id = ?',
      [
        body.word ?? existing.word,
        body.pos ?? existing.pos,
        body.phonetic ?? existing.phonetic,
        body.meaning ?? existing.meaning,
        body.meaning_hi ?? existing.meaning_hi ?? '',
        body.example ?? existing.example ?? '',
        body.example_hi ?? existing.example_hi ?? '',
        nextCat,
        nextType,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM vocabulary WHERE id = ?', [id]);
    res.json({ word: updated });
  } catch (err) {
    console.error('Update vocabulary error:', err);
    res.status(500).json({ error: 'Failed to update card.' });
  }
});

router.post('/bulk-delete', requireAuth, requireAdmin, async (req, res) => {
  try {
    const deleteAll = Boolean(req.body?.deleteAll);
    if (deleteAll) {
      if (req.body?.card_type) {
        const cleanType = normalizeCardType(req.body.card_type);
        const { affectedRows } = await runSql('DELETE FROM vocabulary WHERE card_type = ?', [cleanType]);
        return res.json({ deleted: true, deletedCount: affectedRows || 0 });
      }
      const { affectedRows } = await runSql('DELETE FROM vocabulary');
      return res.json({ deleted: true, deletedCount: affectedRows || 0 });
    }
    const ids = (Array.isArray(req.body?.ids) ? req.body.ids : [])
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) {
      return res.status(400).json({ error: 'Please select at least one item to delete.' });
    }
    const placeholders = ids.map(() => '?').join(',');
    const { affectedRows } = await runSql(`DELETE FROM vocabulary WHERE id IN (${placeholders})`, ids);
    res.json({ deleted: true, deletedCount: affectedRows || 0 });
  } catch (err) {
    console.error('Bulk delete vocabulary error:', err);
    res.status(500).json({ error: 'Failed to delete selected items.' });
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
