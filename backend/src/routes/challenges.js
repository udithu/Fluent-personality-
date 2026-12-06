import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/photo/participant/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const row = await queryOne('SELECT photo_url FROM challenge_participants WHERE id = ?', [id]);
    const raw = String(row?.photo_url || '');
    const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
    if (!match) return res.status(404).type('text/plain').send('Photo not found.');
    res.setHeader('Content-Type', match[1]);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.send(Buffer.from(match[2], 'base64'));
  } catch (err) {
    console.error('Stream challenge photo error:', err);
    res.status(500).type('text/plain').send('Failed to load photo.');
  }
});

export function generateChallengeDates(startDateStr, durationDays) {
  const days = Math.max(1, Math.min(365, Number(durationDays || 30)));
  const baseDate = startDateStr ? new Date(`${startDateStr}T00:00:00Z`) : new Date();
  const validBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;

  const list = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(validBase.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    list.push({
      dayNumber: i + 1,
      date: iso,
      label
    });
  }
  return list;
}

function parseTicks(rawJson) {
  try {
    const parsed = JSON.parse(rawJson || '[]');
    return Array.isArray(parsed) ? Array.from(new Set(parsed.map(String))) : [];
  } catch {
    return [];
  }
}

function formatParticipant(row, validDateSet, durationDays = 30) {
  const ticks = parseTicks(row.daily_ticks_json);
  const completedCount = validDateSet
    ? ticks.filter((t) => validDateSet.has(t)).length
    : Number(row.completed_days || ticks.length);
  const targetDays = Math.max(1, Number(durationDays || (validDateSet ? validDateSet.size : 30) || 30));
  const isCompleted = completedCount >= targetDays;
  return {
    id: row.id,
    challenge_id: row.challenge_id,
    name: row.name,
    photo_url: String(row.photo_url || '').startsWith('data:image/')
      ? `/api/challenges/photo/participant/${row.id}?v=${String(row.photo_url).length}`
      : row.photo_url || '',
    daily_ticks: ticks,
    completed_days: completedCount,
    duration_days: targetDays,
    is_completed: isCompleted,
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at
  };
}

async function getOrCreateActiveChallenge(challengeId = null) {
  if (challengeId) {
    const byId = await queryOne('SELECT * FROM challenges WHERE id = ?', [Number(challengeId)]);
    if (byId) return byId;
  }
  let challenge = await queryOne('SELECT * FROM challenges WHERE is_enabled = 1 ORDER BY id ASC LIMIT 1');
  if (!challenge) {
    challenge = await queryOne('SELECT * FROM challenges ORDER BY id ASC LIMIT 1');
  }
  if (!challenge) {
    const today = new Date().toISOString().slice(0, 10);
    const { lastInsertRowid } = await runSql(
      'INSERT INTO challenges (title, description, start_date, duration_days, is_enabled, congrats_enabled) VALUES (?, ?, ?, ?, 0, 1)',
      ['30-Day English Speaking Challenge', '', today, 30]
    );
    challenge = await queryOne('SELECT * FROM challenges WHERE id = ?', [lastInsertRowid]);
  }
  return challenge;
}

async function listAllChallengesSummary(onlyEnabled = false) {
  const rows = onlyEnabled
    ? await queryAll('SELECT * FROM challenges WHERE is_enabled = 1 ORDER BY id ASC')
    : await queryAll('SELECT * FROM challenges ORDER BY id ASC');
  const todayIso = new Date().toISOString().slice(0, 10);
  const result = [];
  for (const ch of rows) {
    const dates = generateChallengeDates(ch.start_date, ch.duration_days);
    const endDate = dates.length > 0 ? dates[dates.length - 1].date : '';
    const countRow = await queryOne(
      'SELECT COUNT(*) AS cnt FROM challenge_participants WHERE challenge_id = ?',
      [ch.id]
    );
    result.push({
      id: ch.id,
      title: ch.title,
      description: ch.description || '',
      start_date: ch.start_date,
      end_date: endDate,
      duration_days: Number(ch.duration_days || 30),
      is_enabled: Boolean(ch.is_enabled),
      is_completed: Boolean(endDate && todayIso >= endDate),
      congrats_enabled: ch.congrats_enabled !== 0,
      congrats_title: ch.congrats_title || '',
      congrats_message: ch.congrats_message || '',
      participant_count: Number(countRow?.cnt || 0)
    });
  }
  return result;
}

async function buildLeaderboardPayload(includeDisabled = false, challengeId = null) {
  const challenge = await getOrCreateActiveChallenge(challengeId);
  const allChallenges = await listAllChallengesSummary(!includeDisabled);
  const isEnabled = Boolean(challenge.is_enabled);
  const dates = generateChallengeDates(challenge.start_date, challenge.duration_days);
  const endDate = dates.length > 0 ? dates[dates.length - 1].date : '';
  const todayIso = new Date().toISOString().slice(0, 10);
  const isCompleted = Boolean(endDate && todayIso >= endDate);

  const challengeObj = {
    id: challenge.id,
    title: challenge.title,
    description: challenge.description || '',
    start_date: challenge.start_date,
    end_date: endDate,
    duration_days: Number(challenge.duration_days || 30),
    is_enabled: isEnabled,
    is_completed: isCompleted,
    congrats_enabled: challenge.congrats_enabled !== 0,
    congrats_title: challenge.congrats_title || '',
    congrats_message: challenge.congrats_message || ''
  };

  if (!isEnabled && !includeDisabled) {
    return {
      isEnabled: false,
      challenge: challengeObj,
      allChallenges,
      dates: [],
      participants: []
    };
  }

  const validDateSet = new Set(dates.map((d) => d.date));
  const rows = await queryAll(
    'SELECT * FROM challenge_participants WHERE challenge_id = ? ORDER BY completed_days DESC, sort_order ASC, id ASC',
    [challenge.id]
  );

  const participants = rows
    .map((r) => formatParticipant(r, validDateSet, challengeObj.duration_days))
    .sort((a, b) => b.completed_days - a.completed_days || a.sort_order - b.sort_order || a.id - b.id);

  return {
    isEnabled,
    challenge: challengeObj,
    allChallenges,
    dates,
    participants
  };
}

// Public Leaderboard endpoint (supports optional ?challengeId=)
router.get('/leaderboard', async (req, res) => {
  try {
    const cid = req.query.challengeId ? Number(req.query.challengeId) : null;
    const data = await buildLeaderboardPayload(false, cid);
    res.json(data);
  } catch (err) {
    console.error('Get leaderboard error:', err);
    res.status(500).json({ error: 'Failed to load challenge leaderboard.' });
  }
});

// List all challenges
router.get('/list', async (req, res) => {
  try {
    const all = req.query.all === 'true';
    const challenges = await listAllChallengesSummary(!all);
    res.json({ challenges });
  } catch (err) {
    console.error('List challenges error:', err);
    res.status(500).json({ error: 'Failed to list challenges.' });
  }
});

// Admin: Create a new challenge
router.post('/list', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      description = '',
      start_date,
      duration_days = 30,
      is_enabled = true,
      congrats_enabled = true,
      congrats_title = '',
      congrats_message = ''
    } = req.body || {};

    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Challenge title is required.' });
    }
    const cleanDate = String(start_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const cleanDays = Math.max(1, Math.min(365, Number(duration_days || 30)));

    const { lastInsertRowid } = await runSql(
      `INSERT INTO challenges (title, description, start_date, duration_days, is_enabled, congrats_enabled, congrats_title, congrats_message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanTitle,
        String(description || '').trim(),
        cleanDate,
        cleanDays,
        is_enabled ? 1 : 0,
        congrats_enabled ? 1 : 0,
        String(congrats_title || '').trim(),
        String(congrats_message || '').trim()
      ]
    );
    const data = await buildLeaderboardPayload(true, lastInsertRowid);
    res.status(201).json(data);
  } catch (err) {
    console.error('Create challenge error:', err);
    res.status(500).json({ error: 'Failed to create challenge.' });
  }
});

// Admin: Edit an existing challenge by ID
router.put('/list/:challengeId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const cid = Number(req.params.challengeId);
    const existing = await queryOne('SELECT * FROM challenges WHERE id = ?', [cid]);
    if (!existing) {
      return res.status(404).json({ error: 'Challenge not found.' });
    }
    const body = req.body || {};
    const nextTitle = body.title !== undefined ? String(body.title).trim() || existing.title : existing.title;
    const nextDesc = body.description !== undefined ? String(body.description).trim() : (existing.description || '');
    const nextDate = body.start_date !== undefined ? String(body.start_date).slice(0, 10) : existing.start_date;
    const nextDays =
      body.duration_days !== undefined ? Math.max(1, Math.min(365, Number(body.duration_days || 30))) : Number(existing.duration_days || 30);
    const nextEnabled = body.is_enabled !== undefined ? (body.is_enabled ? 1 : 0) : existing.is_enabled;
    const nextCongratsEnabled =
      body.congrats_enabled !== undefined ? (body.congrats_enabled ? 1 : 0) : (existing.congrats_enabled ?? 1);
    const nextCongratsTitle =
      body.congrats_title !== undefined ? String(body.congrats_title).trim() : (existing.congrats_title || '');
    const nextCongratsMessage =
      body.congrats_message !== undefined ? String(body.congrats_message).trim() : (existing.congrats_message || '');

    await runSql(
      `UPDATE challenges
       SET title = ?, description = ?, start_date = ?, duration_days = ?, is_enabled = ?,
           congrats_enabled = ?, congrats_title = ?, congrats_message = ?
       WHERE id = ?`,
      [nextTitle, nextDesc, nextDate, nextDays, nextEnabled, nextCongratsEnabled, nextCongratsTitle, nextCongratsMessage, cid]
    );

    const data = await buildLeaderboardPayload(true, cid);
    res.json(data);
  } catch (err) {
    console.error('Update challenge by ID error:', err);
    res.status(500).json({ error: 'Failed to update challenge.' });
  }
});

// Admin: Delete a challenge by ID
router.delete('/list/:challengeId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const cid = Number(req.params.challengeId);
    const existing = await queryOne('SELECT id FROM challenges WHERE id = ?', [cid]);
    if (!existing) {
      return res.status(404).json({ error: 'Challenge not found.' });
    }
    await runSql('DELETE FROM challenge_30day_finishers WHERE challenge_id = ?', [cid]);
    await runSql('DELETE FROM challenges WHERE id = ?', [cid]);
    const data = await buildLeaderboardPayload(true);
    res.json({ deleted: true, id: cid, ...data });
  } catch (err) {
    console.error('Delete challenge error:', err);
    res.status(500).json({ error: 'Failed to delete challenge.' });
  }
});

// Admin: full view even when disabled (supports ?challengeId=)
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const cid = req.query.challengeId ? Number(req.query.challengeId) : null;
    const data = await buildLeaderboardPayload(true, cid);
    res.json(data);
  } catch (err) {
    console.error('Admin get challenge error:', err);
    res.status(500).json({ error: 'Failed to load challenge settings.' });
  }
});

// Admin: update challenge settings
router.put('/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const challenge = await getOrCreateActiveChallenge();
    const { title, start_date, duration_days, is_enabled } = req.body || {};

    const nextTitle = title !== undefined ? String(title).trim() : challenge.title;
    const nextStart = start_date !== undefined ? String(start_date).trim() : challenge.start_date;
    const nextDuration =
      duration_days !== undefined
        ? Math.max(1, Math.min(365, Number(duration_days || 30)))
        : Number(challenge.duration_days || 30);
    const nextEnabled = is_enabled !== undefined ? (is_enabled ? 1 : 0) : challenge.is_enabled;

    if (!nextTitle) {
      return res.status(400).json({ error: 'Challenge title is required.' });
    }

    await runSql(
      'UPDATE challenges SET title = ?, start_date = ?, duration_days = ?, is_enabled = ? WHERE id = ?',
      [nextTitle, nextStart, nextDuration, nextEnabled, challenge.id]
    );

    const data = await buildLeaderboardPayload(true);
    res.json(data);
  } catch (err) {
    console.error('Update challenge settings error:', err);
    res.status(500).json({ error: 'Failed to update challenge settings.' });
  }
});

// Admin: add participant (supports optional challenge_id)
router.post('/participants', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { challenge_id, name, photo_url = '', daily_ticks = [], completed_days } = req.body || {};
    const challenge = await getOrCreateActiveChallenge(challenge_id || null);
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Participant name is required.' });
    }

    const dates = generateChallengeDates(challenge.start_date, challenge.duration_days);
    const validDateSet = new Set(dates.map((d) => d.date));

    let ticks = Array.isArray(daily_ticks) ? Array.from(new Set(daily_ticks.map(String))) : [];
    if (ticks.length === 0 && Number(completed_days) > 0) {
      const count = Math.min(dates.length, Math.max(0, Number(completed_days)));
      ticks = dates.slice(0, count).map((d) => d.date);
    }

    const finalCompleted = ticks.filter((t) => validDateSet.has(t)).length;
    const { lastInsertRowid } = await runSql(
      `INSERT INTO challenge_participants (challenge_id, name, photo_url, daily_ticks_json, completed_days, sort_order)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [challenge.id, cleanName, String(photo_url || '').trim(), JSON.stringify(ticks), finalCompleted]
    );

    const created = await queryOne('SELECT * FROM challenge_participants WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ participant: formatParticipant(created, validDateSet) });
  } catch (err) {
    console.error('Add participant error:', err);
    res.status(500).json({ error: 'Failed to add participant.' });
  }
});

// Admin: update participant (name, photo_url, daily_ticks)
router.put('/participants/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM challenge_participants WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Participant not found.' });
    }

    const challenge = await queryOne('SELECT * FROM challenges WHERE id = ?', [existing.challenge_id]);
    const dates = generateChallengeDates(challenge?.start_date, challenge?.duration_days);
    const validDateSet = new Set(dates.map((d) => d.date));

    const { name, photo_url, daily_ticks } = req.body || {};
    const nextName = name !== undefined ? String(name).trim() : existing.name;
    if (!nextName) {
      return res.status(400).json({ error: 'Participant name cannot be empty.' });
    }
    const nextPhoto =
      photo_url === undefined || String(photo_url || '').startsWith(`/api/challenges/photo/participant/${id}`)
        ? existing.photo_url
        : String(photo_url || '').trim();
    const nextTicks = Array.isArray(daily_ticks)
      ? Array.from(new Set(daily_ticks.map(String)))
      : parseTicks(existing.daily_ticks_json);
    const nextCompleted = nextTicks.filter((t) => validDateSet.has(t)).length;

    await runSql(
      'UPDATE challenge_participants SET name = ?, photo_url = ?, daily_ticks_json = ?, completed_days = ? WHERE id = ?',
      [nextName, nextPhoto, JSON.stringify(nextTicks), nextCompleted, id]
    );

    const updated = await queryOne('SELECT * FROM challenge_participants WHERE id = ?', [id]);
    res.json({ participant: formatParticipant(updated, validDateSet) });
  } catch (err) {
    console.error('Update participant error:', err);
    res.status(500).json({ error: 'Failed to update participant.' });
  }
});

// Admin: toggle single day tick
router.put('/participants/:id/tick', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM challenge_participants WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Participant not found.' });
    }
    const { dateKey, checked } = req.body || {};
    if (!dateKey) {
      return res.status(400).json({ error: 'dateKey is required.' });
    }

    const challenge = await queryOne('SELECT * FROM challenges WHERE id = ?', [existing.challenge_id]);
    const dates = generateChallengeDates(challenge?.start_date, challenge?.duration_days);
    const validDateSet = new Set(dates.map((d) => d.date));

    let ticks = parseTicks(existing.daily_ticks_json);
    const keyStr = String(dateKey);
    if (checked) {
      if (!ticks.includes(keyStr)) ticks.push(keyStr);
    } else {
      ticks = ticks.filter((t) => t !== keyStr);
    }

    const completedDays = ticks.filter((t) => validDateSet.has(t)).length;
    await runSql('UPDATE challenge_participants SET daily_ticks_json = ?, completed_days = ? WHERE id = ?', [
      JSON.stringify(ticks),
      completedDays,
      id
    ]);

    const updated = await queryOne('SELECT * FROM challenge_participants WHERE id = ?', [id]);
    res.json({ participant: formatParticipant(updated, validDateSet) });
  } catch (err) {
    console.error('Toggle tick error:', err);
    res.status(500).json({ error: 'Failed to update daily tick.' });
  }
});

// Admin: delete participant permanently
router.delete('/participants/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM challenge_participants WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Participant not found.' });
    }
    await runSql('DELETE FROM challenge_participants WHERE id = ?', [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete participant error:', err);
    res.status(500).json({ error: 'Failed to delete participant.' });
  }
});

// Admin: bulk import from Excel/CSV (supports optional challenge_id)
router.post('/import', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { challenge_id, participants = [] } = req.body || {};
    if (!Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({ error: 'No participant rows provided for import.' });
    }

    const challenge = await getOrCreateActiveChallenge(challenge_id || null);
    const dates = generateChallengeDates(challenge.start_date, challenge.duration_days);
    const validDateSet = new Set(dates.map((d) => d.date));

    const importedCount = await withTransaction(async (tx) => {
      let count = 0;
      for (const row of participants) {
        const cleanName = String(row.name || '').trim();
        if (!cleanName) continue;
        const photoUrl = String(row.photo_url || '').trim();
        let ticks = Array.isArray(row.daily_ticks) ? Array.from(new Set(row.daily_ticks.map(String))) : [];
        if (ticks.length === 0 && Number(row.completed_days) > 0) {
          const n = Math.min(dates.length, Math.max(0, Number(row.completed_days)));
          ticks = dates.slice(0, n).map((d) => d.date);
        }
        const completedDays = ticks.filter((t) => validDateSet.has(t)).length;
        await tx.runSql(
          `INSERT INTO challenge_participants (challenge_id, name, photo_url, daily_ticks_json, completed_days, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [challenge.id, cleanName, photoUrl, JSON.stringify(ticks), completedDays, count]
        );
        count += 1;
      }
      return count;
    });

    const data = await buildLeaderboardPayload(true);
    res.status(201).json({ importedCount, ...data });
  } catch (err) {
    console.error('Import participants error:', err);
    res.status(500).json({ error: 'Failed to import participants.' });
  }
});

export default router;
