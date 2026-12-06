import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const MATERIALS_DIR = path.resolve(process.cwd(), 'uploads', 'materials');

function ensureMaterialsDir() {
  if (!fs.existsSync(MATERIALS_DIR)) {
    fs.mkdirSync(MATERIALS_DIR, { recursive: true });
  }
}

function cleanBase64Pdf(base64Str) {
  return String(base64Str || '').replace(/^data:application\/pdf;base64,/i, '').trim();
}

// Losslessly compress uploaded PDF bytes with gzip level 9 before storing in MySQL
function compressPdfBase64(base64Str) {
  const cleaned = cleanBase64Pdf(base64Str);
  const rawBuf = Buffer.from(cleaned, 'base64');
  const gzBuf = zlib.gzipSync(rawBuf, { level: 9 });
  const useGz = gzBuf.length < rawBuf.length;
  const storedData = useGz ? `gz:${gzBuf.toString('base64')}` : cleaned;
  const storedBytes = useGz ? gzBuf.length : rawBuf.length;
  const savedPercent = rawBuf.length > 0 ? Math.max(0, Math.round(((rawBuf.length - storedBytes) / rawBuf.length) * 100)) : 0;
  return {
    storedData,
    rawBuf,
    originalBytes: rawBuf.length,
    storedBytes,
    savedPercent
  };
}

function saveBase64Pdf(rawBuf, originalName = 'material.pdf') {
  ensureMaterialsDir();
  const safeName = String(originalName || 'material.pdf')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.pdf$/i, '');
  const fileName = `${safeName}-${Date.now()}.pdf`;
  const fullPath = path.join(MATERIALS_DIR, fileName);
  fs.writeFileSync(fullPath, rawBuf);
  return {
    pdfUrl: `/uploads/materials/${fileName}`,
    filePath: fullPath
  };
}

async function ensureDefaultMaterialCategories() {
  const existing = await queryAll('SELECT id FROM material_categories LIMIT 1');
  if (existing.length === 0) {
    const defaults = [
      'Daily Vocabulary',
      'Grammar & Tenses',
      'Conversation Scripts',
      'Interview & Career',
      'Public Speaking',
      'General'
    ];
    for (let i = 0; i < defaults.length; i += 1) {
      await runSql('INSERT IGNORE INTO material_categories (name, display_order) VALUES (?, ?)', [defaults[i], i + 1]);
    }
  }
}

router.get('/categories', async (req, res) => {
  try {
    await ensureDefaultMaterialCategories();
    const rows = await queryAll('SELECT id, name, display_order FROM material_categories ORDER BY display_order ASC, name ASC');
    res.json({ categories: rows });
  } catch (err) {
    console.error('Get material categories error:', err);
    res.status(500).json({ error: 'Failed to load PDF categories.' });
  }
});

router.post('/categories', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureDefaultMaterialCategories();
    const name = String(req.body?.name || '').trim().slice(0, 120);
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    const dup = await queryOne('SELECT id FROM material_categories WHERE LOWER(name) = LOWER(?)', [name]);
    if (dup) return res.status(409).json({ error: `Category "${name}" already exists.` });
    const { lastInsertRowid } = await runSql(
      'INSERT INTO material_categories (name, display_order) VALUES (?, ?)',
      [name, Number(req.body?.display_order || 10)]
    );
    const created = await queryOne('SELECT id, name, display_order FROM material_categories WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Create material category error:', err);
    res.status(500).json({ error: 'Failed to add PDF category.' });
  }
});

router.put('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM material_categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    const nextName = String(req.body?.name || '').trim().slice(0, 120);
    if (!nextName) return res.status(400).json({ error: 'Category name is required.' });
    const dup = await queryOne('SELECT id FROM material_categories WHERE LOWER(name) = LOWER(?) AND id != ?', [nextName, id]);
    if (dup) return res.status(409).json({ error: `Category "${nextName}" already exists.` });

    await runSql('UPDATE material_categories SET name = ? WHERE id = ?', [nextName, id]);
    // Sync existing PDFs that used the old category name
    await runSql('UPDATE speaking_materials SET category = ? WHERE category = ?', [nextName, existing.name]);
    const updated = await queryOne('SELECT id, name, display_order FROM material_categories WHERE id = ?', [id]);
    res.json({ category: updated });
  } catch (err) {
    console.error('Update material category error:', err);
    res.status(500).json({ error: 'Failed to update PDF category.' });
  }
});

router.delete('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM material_categories WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    if (existing.name.toLowerCase() === 'general') {
      return res.status(400).json({ error: 'Default "General" category cannot be deleted.' });
    }
    await runSql("UPDATE speaking_materials SET category = 'General' WHERE category = ?", [existing.name]);
    await runSql('DELETE FROM material_categories WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete material category error:', err);
    res.status(500).json({ error: 'Failed to delete PDF category.' });
  }
});

router.get('/', async (req, res) => {
  try {
    await ensureDefaultMaterialCategories();
    const allMaterials = await queryAll(
      'SELECT id, heading, description, category, pdf_url, file_path, created_at FROM speaking_materials ORDER BY id DESC'
    );
    const catRows = await queryAll('SELECT name FROM material_categories ORDER BY display_order ASC, name ASC');
    const usedCats = new Set(allMaterials.map((m) => String(m.category || 'General').trim() || 'General'));
    const categories = Array.from(new Set([...catRows.map((c) => c.name).filter((n) => usedCats.has(n)), ...usedCats]));

    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();

    let filtered = allMaterials;
    if (category && category !== 'All') {
      filtered = filtered.filter((m) => String(m.category || 'General').toLowerCase() === category.toLowerCase());
    }
    if (search) {
      filtered = filtered.filter((m) => {
        const hay = `${m.heading || ''} ${m.description || ''} ${m.category || ''}`.toLowerCase();
        return hay.includes(search);
      });
    }

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 10)));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit);

    res.json({
      materials: allMaterials,
      paginated: items,
      categories,
      page: safePage,
      limit,
      total,
      totalAll: allMaterials.length,
      totalPages
    });
  } catch (err) {
    console.error('Get speaking materials error:', err);
    res.status(500).json({ error: 'Failed to load speaking materials.' });
  }
});

// Stream uploaded PDF directly from MySQL (auto-decompresses gzip, survives Hostinger redeploys!)
router.get('/:id/file', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const row = await queryOne('SELECT heading, file_path, pdf_data FROM speaking_materials WHERE id = ?', [id]);
    if (!row) return res.status(404).type('text/plain').send('PDF material not found.');

    const safeFileName = `${String(row.heading || 'speaking-material').replace(/[^a-zA-Z0-9._-]+/g, '_')}.pdf`;
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';

    if (row.pdf_data) {
      const rawStr = String(row.pdf_data);
      const buf = rawStr.startsWith('gz:')
        ? zlib.gunzipSync(Buffer.from(rawStr.slice(3), 'base64'))
        : Buffer.from(rawStr, 'base64');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeFileName}"`);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    }

    if (row.file_path && fs.existsSync(row.file_path)) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeFileName}"`);
      return res.sendFile(row.file_path);
    }

    return res.status(404).type('text/plain').send('PDF file is not available on disk. Please re-upload from Admin Panel.');
  } catch (err) {
    console.error('Stream speaking material PDF error:', err);
    res.status(500).type('text/plain').send('Failed to stream PDF.');
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { heading, description = '', category = 'General', pdf_url = '', pdf_base64 = '', file_name = '' } = req.body || {};
    if (!heading || !String(heading).trim()) {
      return res.status(400).json({ error: 'Heading is required.' });
    }

    const cleanCategory = String(category || 'General').trim().slice(0, 120) || 'General';
    let finalUrl = String(pdf_url || '').trim();
    let finalFilePath = '';
    let pdfData = null;
    let compression = null;

    if (pdf_base64 && String(pdf_base64).trim()) {
      const comp = compressPdfBase64(pdf_base64);
      pdfData = comp.storedData;
      compression = {
        originalBytes: comp.originalBytes,
        storedBytes: comp.storedBytes,
        savedPercent: comp.savedPercent
      };
      try {
        const saved = saveBase64Pdf(comp.rawBuf, file_name || heading);
        finalFilePath = saved.filePath;
      } catch {}
    }

    if (!finalUrl && !pdfData) {
      return res.status(400).json({ error: 'Please upload a PDF file or provide a PDF URL.' });
    }

    const { lastInsertRowid } = await runSql(
      `INSERT INTO speaking_materials (heading, description, category, pdf_url, file_path, pdf_data)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [String(heading).trim(), String(description || '').trim(), cleanCategory, finalUrl || 'pending', finalFilePath, pdfData]
    );
    if (pdfData) {
      await runSql('UPDATE speaking_materials SET pdf_url = ? WHERE id = ?', [`/api/materials/${lastInsertRowid}/file`, lastInsertRowid]);
    }
    const created = await queryOne(
      'SELECT id, heading, description, category, pdf_url, file_path, created_at FROM speaking_materials WHERE id = ?',
      [lastInsertRowid]
    );
    res.status(201).json({ material: created, compression });
  } catch (err) {
    console.error('Create speaking material error:', err);
    res.status(500).json({ error: 'Failed to create speaking material.' });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM speaking_materials WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Material not found.' });
    }
    const { heading, description, category, pdf_url, pdf_base64, file_name } = req.body || {};
    const nextCategory =
      category !== undefined ? String(category || 'General').trim().slice(0, 120) || 'General' : existing.category || 'General';
    let nextUrl = pdf_url !== undefined ? String(pdf_url).trim() : existing.pdf_url;
    let nextFilePath = existing.file_path || '';
    let nextPdfData = existing.pdf_data || null;
    let compression = null;

    if (pdf_base64 && String(pdf_base64).trim()) {
      const comp = compressPdfBase64(pdf_base64);
      nextPdfData = comp.storedData;
      nextUrl = `/api/materials/${id}/file`;
      compression = {
        originalBytes: comp.originalBytes,
        storedBytes: comp.storedBytes,
        savedPercent: comp.savedPercent
      };
      try {
        const saved = saveBase64Pdf(comp.rawBuf, file_name || heading || existing.heading);
        nextFilePath = saved.filePath;
      } catch {}
    }

    await runSql(
      'UPDATE speaking_materials SET heading = ?, description = ?, category = ?, pdf_url = ?, file_path = ?, pdf_data = ? WHERE id = ?',
      [
        heading !== undefined ? String(heading).trim() : existing.heading,
        description !== undefined ? String(description).trim() : existing.description,
        nextCategory,
        nextUrl,
        nextFilePath,
        nextPdfData,
        id
      ]
    );
    const updated = await queryOne(
      'SELECT id, heading, description, category, pdf_url, file_path, created_at FROM speaking_materials WHERE id = ?',
      [id]
    );
    res.json({ material: updated, compression });
  } catch (err) {
    console.error('Update speaking material error:', err);
    res.status(500).json({ error: 'Failed to update speaking material.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM speaking_materials WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Material not found.' });
    }
    const filePaths = existing.file_path ? [existing.file_path] : [];
    await runSql(
      `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
       VALUES ('speaking_material', ?, ?, ?, ?)`,
      [existing.id, existing.heading, JSON.stringify(existing), JSON.stringify(filePaths)]
    );
    await runSql('DELETE FROM speaking_materials WHERE id = ?', [id]);
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete speaking material error:', err);
    res.status(500).json({ error: 'Failed to delete speaking material.' });
  }
});

export default router;
