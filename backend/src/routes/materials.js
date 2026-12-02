import express from 'express';
import fs from 'fs';
import path from 'path';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const MATERIALS_DIR = path.resolve(process.cwd(), 'uploads', 'materials');

function ensureMaterialsDir() {
  if (!fs.existsSync(MATERIALS_DIR)) {
    fs.mkdirSync(MATERIALS_DIR, { recursive: true });
  }
}

function saveBase64Pdf(base64Str, originalName = 'material.pdf') {
  ensureMaterialsDir();
  const cleaned = String(base64Str).replace(/^data:application\/pdf;base64,/i, '');
  const safeName = String(originalName || 'material.pdf')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.pdf$/i, '');
  const fileName = `${safeName}-${Date.now()}.pdf`;
  const fullPath = path.join(MATERIALS_DIR, fileName);
  fs.writeFileSync(fullPath, Buffer.from(cleaned, 'base64'));
  return {
    pdfUrl: `/uploads/materials/${fileName}`,
    filePath: fullPath
  };
}

router.get('/', async (req, res) => {
  try {
    const allMaterials = await queryAll('SELECT * FROM speaking_materials ORDER BY id DESC');
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 5)));
    const total = allMaterials.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = allMaterials.slice(start, start + limit);

    res.json({
      materials: allMaterials,
      paginated: items,
      page,
      limit,
      total,
      totalPages
    });
  } catch (err) {
    console.error('Get speaking materials error:', err);
    res.status(500).json({ error: 'Failed to load speaking materials.' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { heading, description = '', pdf_url = '', pdf_base64 = '', file_name = '' } = req.body || {};
    if (!heading || !String(heading).trim()) {
      return res.status(400).json({ error: 'Heading is required.' });
    }

    let finalUrl = String(pdf_url || '').trim();
    let finalFilePath = '';

    if (pdf_base64 && String(pdf_base64).trim()) {
      const saved = saveBase64Pdf(pdf_base64, file_name || heading);
      finalUrl = saved.pdfUrl;
      finalFilePath = saved.filePath;
    }

    if (!finalUrl) {
      return res.status(400).json({ error: 'Please upload a PDF file or provide a PDF URL.' });
    }

    const { lastInsertRowid } = await runSql(
      `INSERT INTO speaking_materials (heading, description, pdf_url, file_path)
       VALUES (?, ?, ?, ?)`,
      [String(heading).trim(), String(description || '').trim(), finalUrl, finalFilePath]
    );
    const created = await queryOne('SELECT * FROM speaking_materials WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ material: created });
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
    const { heading, description, pdf_url, pdf_base64, file_name } = req.body || {};
    let nextUrl = pdf_url !== undefined ? String(pdf_url).trim() : existing.pdf_url;
    let nextFilePath = existing.file_path || '';

    if (pdf_base64 && String(pdf_base64).trim()) {
      const saved = saveBase64Pdf(pdf_base64, file_name || heading || existing.heading);
      nextUrl = saved.pdfUrl;
      nextFilePath = saved.filePath;
    }

    await runSql(
      'UPDATE speaking_materials SET heading = ?, description = ?, pdf_url = ?, file_path = ? WHERE id = ?',
      [
        heading !== undefined ? String(heading).trim() : existing.heading,
        description !== undefined ? String(description).trim() : existing.description,
        nextUrl,
        nextFilePath,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM speaking_materials WHERE id = ?', [id]);
    res.json({ material: updated });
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
