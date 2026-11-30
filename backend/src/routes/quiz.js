import express from 'express';
import { queryOne, runSql } from '../db.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/submit', optionalAuth, (req, res) => {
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

    const recommendedCourse =
      queryOne('SELECT id, slug, title, category, level, duration, price_inr, original_price_inr, short_desc FROM courses WHERE slug = ?', [
        targetSlug
      ]) || queryOne('SELECT id, slug, title, category, level, duration, price_inr, original_price_inr, short_desc FROM courses LIMIT 1');

    runSql(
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
