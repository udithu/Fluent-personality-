import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const enrollments = await queryAll(
      `SELECT e.course_id, e.enrolled_at, e.certificate_allowed, c.slug, c.title, c.category, c.level, c.duration, c.syllabus_json, c.course_link, c.course_link_label, c.course_links_json, c.course_images_json, c.course_videos_json
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       WHERE e.user_id = ?
       ORDER BY e.id DESC`,
      [req.user.id]
    );

    const lessonRows = await queryAll(
      'SELECT course_id, lesson_id, completed, completed_at FROM lesson_progress WHERE user_id = ? AND completed = 1',
      [req.user.id]
    );

    const vocabRows = await queryAll(
      'SELECT word, mastered FROM vocab_mastery WHERE user_id = ? AND mastered = 1',
      [req.user.id]
    );

    const homeworkRows = await queryAll(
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
      let courseLinks = [];
      let courseImages = [];
      let courseVideos = [];
      try { courseLinks = JSON.parse(e.course_links_json || '[]'); } catch {}
      try { courseImages = JSON.parse(e.course_images_json || '[]'); } catch {}
      try { courseVideos = JSON.parse(e.course_videos_json || '[]'); } catch {}
      if (courseLinks.length === 0 && e.course_link) {
        courseLinks = [{ label: e.course_link_label || 'Open Course / Join Class', url: e.course_link }];
      }
      return {
        courseId: e.course_id,
        slug: e.slug,
        title: e.title,
        category: e.category,
        level: e.level,
        duration: e.duration,
        courseLink: e.course_link || (courseLinks[0]?.url || ''),
        courseLinkLabel: e.course_link_label || (courseLinks[0]?.label || 'Open Course / Join Class'),
        courseLinks,
        courseImages,
        courseVideos,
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

router.post('/lesson', requireAuth, async (req, res) => {
  try {
    const { courseId, lessonId, completed = true } = req.body || {};
    if (!courseId || !lessonId) {
      return res.status(400).json({ error: 'courseId and lessonId are required.' });
    }

    const existing = await queryOne(
      'SELECT id FROM lesson_progress WHERE user_id = ? AND course_id = ? AND lesson_id = ?',
      [req.user.id, Number(courseId), String(lessonId)]
    );

    if (existing) {
      await runSql(
        'UPDATE lesson_progress SET completed = ?, completed_at = NOW() WHERE id = ?',
        [completed ? 1 : 0, existing.id]
      );
    } else {
      await runSql(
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

router.post('/vocab', requireAuth, async (req, res) => {
  try {
    const { word, mastered = true } = req.body || {};
    if (!word) {
      return res.status(400).json({ error: 'word is required.' });
    }
    const existing = await queryOne('SELECT id FROM vocab_mastery WHERE user_id = ? AND word = ?', [
      req.user.id,
      String(word)
    ]);
    if (existing) {
      await runSql('UPDATE vocab_mastery SET mastered = ?, updated_at = NOW() WHERE id = ?', [
        mastered ? 1 : 0,
        existing.id
      ]);
    } else {
      await runSql('INSERT INTO vocab_mastery (user_id, word, mastered) VALUES (?, ?, ?)', [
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

router.post('/homework', requireAuth, async (req, res) => {
  try {
    const { taskKey, title, completed } = req.body || {};
    if (!taskKey) {
      return res.status(400).json({ error: 'taskKey is required.' });
    }
    const existing = await queryOne('SELECT id FROM homework_tasks WHERE user_id = ? AND task_key = ?', [
      req.user.id,
      String(taskKey)
    ]);
    if (existing) {
      await runSql('UPDATE homework_tasks SET completed = ?, title = COALESCE(?, title), updated_at = NOW() WHERE id = ?', [
        completed ? 1 : 0,
        title ? String(title).trim() : null,
        existing.id
      ]);
      const updated = await queryOne('SELECT id, task_key, title, completed FROM homework_tasks WHERE id = ?', [existing.id]);
      return res.json({ ok: true, task: updated });
    } else {
      const { lastInsertRowid } = await runSql(
        'INSERT INTO homework_tasks (user_id, course_id, task_key, title, completed) VALUES (?, 0, ?, ?, ?)',
        [req.user.id, String(taskKey), String(title || taskKey).trim(), completed ? 1 : 0]
      );
      const created = await queryOne('SELECT id, task_key, title, completed FROM homework_tasks WHERE id = ?', [lastInsertRowid]);
      return res.json({ ok: true, task: created });
    }
  } catch (err) {
    console.error('Update homework error:', err);
    res.status(500).json({ error: 'Failed to update homework task.' });
  }
});

router.put('/homework/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM homework_tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!existing) {
      return res.status(404).json({ error: 'Checklist / homework item not found.' });
    }
    const nextTitle =
      req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    if (!nextTitle) {
      return res.status(400).json({ error: 'Task title cannot be empty.' });
    }
    const nextCompleted =
      req.body?.completed !== undefined ? (req.body.completed ? 1 : 0) : existing.completed;

    await runSql(
      'UPDATE homework_tasks SET title = ?, completed = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
      [nextTitle, nextCompleted, id, req.user.id]
    );
    const updated = await queryOne('SELECT id, task_key, title, completed FROM homework_tasks WHERE id = ?', [id]);
    res.json({ ok: true, task: updated });
  } catch (err) {
    console.error('Edit homework error:', err);
    res.status(500).json({ error: 'Failed to edit checklist / homework item.' });
  }
});

router.delete('/homework/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM homework_tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!existing) {
      return res.status(404).json({ error: 'Checklist / homework item not found.' });
    }
    await runSql('DELETE FROM homework_tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ ok: true, deleted: true, id });
  } catch (err) {
    console.error('Delete homework error:', err);
    res.status(500).json({ error: 'Failed to delete checklist / homework item.' });
  }
});

router.post('/streak-freeze', requireAuth, async (req, res) => {
  try {
    if (req.user.streak_freezes <= 0) {
      return res.status(400).json({ error: 'No streak freezes remaining.' });
    }
    await runSql('UPDATE users SET streak_freezes = streak_freezes - 1 WHERE id = ?', [req.user.id]);
    const updated = await queryOne('SELECT streak_freezes FROM users WHERE id = ?', [req.user.id]);
    res.json({ streakFreezes: updated.streak_freezes });
  } catch (err) {
    console.error('Streak freeze error:', err);
    res.status(500).json({ error: 'Failed to use streak freeze.' });
  }
});

export default router;
