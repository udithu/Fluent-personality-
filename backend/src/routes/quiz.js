import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { optionalAuth, requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function formatQuestion(row) {
  if (!row) return null;
  let options = [];
  try {
    options = JSON.parse(row.options_json || '[]');
  } catch {
    options = [];
  }
  return {
    id: row.id,
    question: row.question,
    is_goal: Boolean(row.is_goal),
    display_order: Number(row.display_order || 1),
    options,
    created_at: row.created_at
  };
}

router.get('/questions', async (req, res) => {
  try {
    const rows = await queryAll('SELECT * FROM quiz_questions ORDER BY display_order ASC, id ASC');
    res.json({ questions: rows.map(formatQuestion) });
  } catch (err) {
    console.error('Get quiz questions error:', err);
    res.status(500).json({ error: 'Failed to load quiz questions.' });
  }
});

router.post('/questions', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { question, options = [], is_goal = false, display_order = 1 } = req.body || {};
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: 'Question text is required.' });
    }
    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: 'At least 2 options are required.' });
    }
    const cleanOptions = options
      .filter((o) => o && String(o.label || '').trim())
      .map((o) => ({
        label: String(o.label).trim(),
        score: Number(o.score || 1),
        ...(o.goal ? { goal: String(o.goal).trim() } : {})
      }));

    const { lastInsertRowid } = await runSql(
      'INSERT INTO quiz_questions (question, options_json, is_goal, display_order) VALUES (?, ?, ?, ?)',
      [String(question).trim(), JSON.stringify(cleanOptions), is_goal ? 1 : 0, Number(display_order || 1)]
    );
    const created = await queryOne('SELECT * FROM quiz_questions WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ question: formatQuestion(created) });
  } catch (err) {
    console.error('Create quiz question error:', err);
    res.status(500).json({ error: 'Failed to create quiz question.' });
  }
});

router.put('/questions/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM quiz_questions WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Quiz question not found.' });
    }
    const { question, options, is_goal, display_order } = req.body || {};
    const nextOptionsJson = Array.isArray(options)
      ? JSON.stringify(
          options
            .filter((o) => o && String(o.label || '').trim())
            .map((o) => ({
              label: String(o.label).trim(),
              score: Number(o.score || 1),
              ...(o.goal ? { goal: String(o.goal).trim() } : {})
            }))
        )
      : existing.options_json;

    await runSql(
      'UPDATE quiz_questions SET question = ?, options_json = ?, is_goal = ?, display_order = ? WHERE id = ?',
      [
        question !== undefined ? String(question).trim() : existing.question,
        nextOptionsJson,
        is_goal !== undefined ? (is_goal ? 1 : 0) : existing.is_goal,
        display_order !== undefined ? Number(display_order) : existing.display_order,
        id
      ]
    );
    const updated = await queryOne('SELECT * FROM quiz_questions WHERE id = ?', [id]);
    res.json({ question: formatQuestion(updated) });
  } catch (err) {
    console.error('Update quiz question error:', err);
    res.status(500).json({ error: 'Failed to update quiz question.' });
  }
});

router.delete('/questions/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM quiz_questions WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Quiz question not found.' });
    }
    await runSql(
      `INSERT INTO bin_items (item_type, original_id, title, payload_json, file_paths_json)
       VALUES ('quiz_question', ?, ?, ?, '[]')`,
      [existing.id, existing.question, JSON.stringify(existing)]
    );
    await runSql('DELETE FROM quiz_questions WHERE id = ?', [id]);
    res.json({ deleted: true, movedToBin: true, id });
  } catch (err) {
    console.error('Delete quiz question error:', err);
    res.status(500).json({ error: 'Failed to delete quiz question.' });
  }
});

router.post('/submit', optionalAuth, async (req, res) => {
  try {
    const { answers = {}, goal = '' } = req.body || {};
    const values = Object.values(answers).map(Number).filter((n) => !Number.isNaN(n));
    const total = values.reduce((a, b) => a + b, 0);
    const maxPossible = Math.max(1, values.length * 4);
    const score = Math.round((total / maxPossible) * 100);

    let level = 'Foundation Builder';
    let targetSlug = 'spoken-english-mastery';

    if (goal === 'writing') {
      targetSlug = score >= 65 ? 'professional-english-writing' : 'grammar-precision-storytelling';
      level = score >= 65 ? 'Intermediate Communicator' : 'Foundation Builder';
    } else if (goal === 'personality') {
      targetSlug = score >= 70 ? 'charisma-personality-public-speaking' : 'interview-cracking-gd-pro';
      level = score >= 70 ? 'Confident Speaker' : 'Emerging Leader';
    } else if (goal === 'all') {
      targetSlug = 'complete-fluency-trio-combo';
      level = score >= 70 ? 'Advanced Track Ready' : '360° Growth Track';
    } else {
      if (score >= 75) {
        level = 'Executive Ready';
        targetSlug = 'fluent-executive-speaking';
      } else if (score >= 50) {
        level = 'Intermediate Communicator';
        targetSlug = 'spoken-english-mastery';
      } else {
        level = 'Foundation Builder';
        targetSlug = 'spoken-english-mastery';
      }
    }

    const courseCols = 'id, slug, title, category, level, duration, price_inr, original_price_inr, is_free, is_coming_soon, short_desc';
    const recommendedCourse =
      (await queryOne(`SELECT ${courseCols} FROM courses WHERE slug = ? AND is_coming_soon = 0`, [targetSlug])) ||
      (await queryOne(`SELECT ${courseCols} FROM courses WHERE is_coming_soon = 0 ORDER BY id ASC LIMIT 1`)) ||
      (await queryOne(`SELECT ${courseCols} FROM courses WHERE slug = ?`, [targetSlug])) ||
      (await queryOne(`SELECT ${courseCols} FROM courses ORDER BY id ASC LIMIT 1`));

    await runSql(
      `INSERT INTO quiz_results (user_id, answers_json, score, level, recommended_course_id)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.user ? req.user.id : null,
        JSON.stringify({ answers, goal }),
        score,
        level,
        recommendedCourse ? recommendedCourse.id : null
      ]
    );

    res.json({
      score,
      level,
      recommendedCourse
    });
  } catch (err) {
    console.error('Quiz submit error:', err);
    res.status(500).json({ error: 'Failed to evaluate quiz.' });
  }
});

export default router;
