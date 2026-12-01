import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  try {
    const enrollments = queryAll(
      `SELECT e.course_id, e.enrolled_at, e.certificate_allowed, c.slug, c.title, c.category, c.level, c.duration, c.syllabus_json, c.course_link, c.course_link_label
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       WHERE e.user_id = ?
       ORDER BY e.id DESC`,
      [req.user.id]
    );

    const lessonRows = queryAll(
      'SELECT course_id, lesson_id, completed, completed_at FROM lesson_progress WHERE user_id = ? AND completed = 1',
      [req.user.id]
    );

    const vocabRows = queryAll(
      'SELECT word, mastered FROM vocab_mastery WHERE user_id = ? AND mastered = 1',
      [req.user.id]
    );

    const homeworkRows = queryAll(
      'SELECT id, task_key, title, completed FROM homework_tasks WHERE user_id = ? ORDER BY id ASC',
      [req.user.id]
    );

    const enrolledCourses = enrollments.map((e) => {
      const syllabus = JSON.parse(e.syllabus_json || '[]');
      const totalLessons = syllabus.reduce((acc, m) => acc + (m.lessons ? m.lessons.length : 0), 0);
      const completedLessonIds = lessonRows
        .filter((l) => l.course_id === e.course_id)
        .map((l) => l.lesson_id);
      const progressPercent = totalLessons > 0 ? Math.round((completedLessonIds.length / totalLessons) * 100) : 0;
      return {
        courseId: e.course_id,
        slug: e.slug,
        title: e.title,
        category: e.category,
        level: e.level,
        duration: e.duration,
        courseLink: e.course_link || '',
        courseLinkLabel: e.course_link_label || 'Open Course / Join Class',
        certificateAllowed: Boolean(e.certificate_allowed),
        enrolledAt: e.enrolled_at,
        syllabus,
        totalLessons,
        completedLessonIds,
        progressPercent
      };
    });

    res.json({
      streakDays: req.user.streak_days,
      streakFreezes: req.user.streak_freezes,
      enrolledCourses,
      masteredWords: vocabRows.map((v) => v.word),
      homeworkTasks: homeworkRows
    });
  } catch (err) {
    console.error('Get progress error:', err);
    res.status(500).json({ error: 'Failed to load learning progress.' });
  }
});

router.post('/lesson', requireAuth, (req, res) => {
  try {
    const { courseId, lessonId, completed = true } = req.body || {};
    if (!courseId || !lessonId) {
      return res.status(400).json({ error: 'courseId and lessonId are required.' });
    }

    const existing = queryOne(
      'SELECT id FROM lesson_progress WHERE user_id = ? AND course_id = ? AND lesson_id = ?',
      [req.user.id, Number(courseId), String(lessonId)]
    );

    if (existing) {
      runSql(
        'UPDATE lesson_progress SET completed = ?, completed_at = datetime("now") WHERE id = ?',
        [completed ? 1 : 0, existing.id]
      );
    } else {
      runSql(
        'INSERT INTO lesson_progress (user_id, course_id, lesson_id, completed) VALUES (?, ?, ?, ?)',
        [req.user.id, Number(courseId), String(lessonId), completed ? 1 : 0]
      );
    }

    res.json({ ok: true, courseId: Number(courseId), lessonId: String(lessonId), completed: Boolean(completed) });
  } catch (err) {
    console.error('Update lesson progress error:', err);
    res.status(500).json({ error: 'Failed to update lesson progress.' });
  }
});

router.post('/vocab', requireAuth, (req, res) => {
  try {
    const { word, mastered = true } = req.body || {};
    if (!word) {
      return res.status(400).json({ error: 'word is required.' });
    }
    const existing = queryOne('SELECT id FROM vocab_mastery WHERE user_id = ? AND word = ?', [
      req.user.id,
      String(word)
    ]);
    if (existing) {
      runSql('UPDATE vocab_mastery SET mastered = ?, updated_at = datetime("now") WHERE id = ?', [
        mastered ? 1 : 0,
        existing.id
      ]);
    } else {
      runSql('INSERT INTO vocab_mastery (user_id, word, mastered) VALUES (?, ?, ?)', [
        req.user.id,
        String(word),
        mastered ? 1 : 0
      ]);
    }
    res.json({ ok: true, word, mastered: Boolean(mastered) });
  } catch (err) {
    console.error('Update vocab error:', err);
    res.status(500).json({ error: 'Failed to sync vocabulary mastery.' });
  }
});

router.post('/homework', requireAuth, (req, res) => {
  try {
    const { taskKey, title, completed } = req.body || {};
    if (!taskKey) {
      return res.status(400).json({ error: 'taskKey is required.' });
    }
    const existing = queryOne('SELECT id FROM homework_tasks WHERE user_id = ? AND task_key = ?', [
      req.user.id,
      String(taskKey)
    ]);
    if (existing) {
      runSql('UPDATE homework_tasks SET completed = ?, updated_at = datetime("now") WHERE id = ?', [
        completed ? 1 : 0,
        existing.id
      ]);
    } else {
      runSql(
        'INSERT INTO homework_tasks (user_id, course_id, task_key, title, completed) VALUES (?, 0, ?, ?, ?)',
        [req.user.id, String(taskKey), String(title || taskKey), completed ? 1 : 0]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Update homework error:', err);
    res.status(500).json({ error: 'Failed to update homework task.' });
  }
});

router.post('/streak-freeze', requireAuth, (req, res) => {
  try {
    if (req.user.streak_freezes <= 0) {
      return res.status(400).json({ error: 'No streak freezes remaining.' });
    }
    runSql('UPDATE users SET streak_freezes = streak_freezes - 1 WHERE id = ?', [req.user.id]);
    const updated = queryOne('SELECT streak_freezes FROM users WHERE id = ?', [req.user.id]);
    res.json({ streakFreezes: updated.streak_freezes });
  } catch (err) {
    console.error('Streak freeze error:', err);
    res.status(500).json({ error: 'Failed to use streak freeze.' });
  }
});

export default router;
