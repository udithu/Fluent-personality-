import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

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

function formatParticipant(row, validDateSet) {
  const ticks = parseTicks(row.daily_ticks_json);
  const completedCount = validDateSet
    ? ticks.filter((t) => validDateSet.has(t)).length
    : Number(row.completed_days || ticks.length);
  return {
    id: row.id,
    challenge_id: row.challenge_id,
    name: row.name,
    photo_url: row.photo_url || '',
    daily_ticks: ticks,
    completed_days: completedCount,
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at
  };
}

async function getOrCreateActiveChallenge() {
  let challenge = await queryOne('SELECT * FROM challenges ORDER BY id ASC LIMIT 1');
  if (!challenge) {
    const today = new Date().toISOString().slice(0, 10);
    const { lastInsertRowid } = await runSql(
      'INSERT INTO challenges (title, start_date, duration_days, is_enabled) VALUES (?, ?, ?, 0)',
      ['30-Day English Speaking Challenge', today, 30]
    );
    challenge = await queryOne('SELECT * FROM challenges WHERE id = ?', [lastInsertRowid]);
  }
  return challenge;
}

async function buildLeaderboardPayload(includeDisabled = false) {
  const challenge = await getOrCreateActiveChallenge();
  const isEnabled = Boolean(challenge.is_enabled);
  if (!isEnabled && !includeDisabled) {
    return {
      isEnabled: false,
      challenge: {
        id: challenge.id,
        title: challenge.title,
        start_date: challenge.start_date,
        duration_days: Number(challenge.duration_days || 30),
        is_enabled: false
      },
      dates: [],
      participants: []
    };
  }

  const dates = generateChallengeDates(challenge.start_date, challenge.duration_days);
  const validDateSet = new Set(dates.map((d) => d.date));
  const rows = await queryAll(
    'SELECT * FROM challenge_participants WHERE challenge_id = ? ORDER BY completed_days DESC, sort_order ASC, id ASC',
    [challenge.id]
  );

  const participants = rows
    .map((r) => formatParticipant(r, validDateSet))
    .sort((a, b) => b.completed_days - a.completed_days || a.sort_order - b.sort_order || a.id - b.id);

  return {
    isEnabled,
    challenge: {
      id: challenge.id,
      title: challenge.title,
      start_date: challenge.start_date,
      duration_days: Number(challenge.duration_days || 30),
      is_enabled: isEnabled
    },
    dates,
    participants
  };
}

// Public Leaderboard endpoint
router.get('/leaderboard', async (req, res) => {
  try {
    const data = await buildLeaderboardPayload(false);
    res.json(data);
  } catch (err) {
    console.error('Get leaderboard error:', err);
    res.status(500).json({ error: 'Failed to load challenge leaderboard.' });
  }
});

// Admin: full view even when disabled
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const data = await buildLeaderboardPayload(true);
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

// Admin: add participant
router.post('/participants', requireAuth, requireAdmin, async (req, res) => {
  try {
    const challenge = await getOrCreateActiveChallenge();
    const { name, photo_url = '', daily_ticks = [], completed_days } = req.body || {};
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
    const nextPhoto = photo_url !== undefined ? String(photo_url || '').trim() : existing.photo_url;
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

// Admin: bulk import from Excel/CSV
router.post('/import', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { participants = [] } = req.body || {};
    if (!Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({ error: 'No participant rows provided for import.' });
    }

    const challenge = await getOrCreateActiveChallenge();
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
