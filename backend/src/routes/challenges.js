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
    photo_url: row.photo_url || '',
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

// --- Challenge Completion Congratulations Poster & Finishers (linked to challenge) ---
async function build30DayPosterPayload(challengeId = null) {
  const settingsRows = await queryAll(
    "SELECT `key`, `value` FROM site_settings WHERE `key` IN ('challenge_30day_poster_enabled','challenge_30day_poster_title','challenge_30day_poster_message')"
  );
  const cfg = {};
  for (const r of settingsRows) cfg[r.key] = r.value;

  const leaderboard = await buildLeaderboardPayload(true, challengeId);
  const activeChallenge = leaderboard.challenge;
  const globalEnabled = cfg.challenge_30day_poster_enabled !== 'false';
  const enabled = globalEnabled && (activeChallenge?.congrats_enabled !== false);
  const durationDays = Math.max(1, Number(activeChallenge?.duration_days || 30));
  const title =
    activeChallenge?.congrats_title ||
    cfg.challenge_30day_poster_title ||
    `Congratulations to Our ${durationDays}-Day Challenge Finishers!`;
  const message =
    activeChallenge?.congrats_message ||
    cfg.challenge_30day_poster_message ||
    `Every single day of practice builds unshakable confidence. Celebrating our dedicated learners who completed all ${durationDays} days!`;

  const firstChallengeRow = await queryOne('SELECT id FROM challenges ORDER BY id ASC LIMIT 1');
  const isFirstChallenge = Boolean(activeChallenge?.id && firstChallengeRow?.id === activeChallenge.id);

  const manualFinishers = activeChallenge?.id
    ? isFirstChallenge
      ? await queryAll(
          'SELECT * FROM challenge_30day_finishers WHERE challenge_id = ? OR challenge_id IS NULL ORDER BY days_completed DESC, sort_order ASC, id ASC',
          [activeChallenge.id]
        )
      : await queryAll(
          'SELECT * FROM challenge_30day_finishers WHERE challenge_id = ? ORDER BY days_completed DESC, sort_order ASC, id ASC',
          [activeChallenge.id]
        )
    : await queryAll('SELECT * FROM challenge_30day_finishers ORDER BY days_completed DESC, sort_order ASC, id ASC');

  const dates = Array.isArray(leaderboard.dates) ? leaderboard.dates : [];
  const lastChallengeDate = dates.length > 0 ? dates[dates.length - 1].date : '';
  const todayIso = new Date().toISOString().slice(0, 10);
  const isChallengeCompleted = Boolean(lastChallengeDate && todayIso >= lastChallengeDate);

  const allParticipants = Array.isArray(leaderboard.participants) ? leaderboard.participants : [];
  const participantById = new Map(allParticipants.map((p) => [Number(p.id), p]));
  const participantByName = new Map(allParticipants.map((p) => [p.name.trim().toLowerCase(), p]));

  // Auto-include participants who completed the full configured challenge duration
  const autoCompleted = allParticipants.filter(
    (p) => Boolean(p.is_completed) && Number(p.completed_days || 0) >= durationDays
  );

  const challengeTitle = activeChallenge?.title || `${durationDays}-Day Fluency Challenge`;
  const challengeStartDate = activeChallenge?.start_date || '';

  const merged = [];
  for (const f of manualFinishers) {
    const linkedParticipant =
      (f.participant_id ? participantById.get(Number(f.participant_id)) : null) ||
      participantByName.get(String(f.name || '').trim().toLowerCase()) ||
      null;

    // If linked to an active challenge participant who has NOT completed the target duration, exclude them
    if (linkedParticipant && (!linkedParticipant.is_completed || Number(linkedParticipant.completed_days || 0) < durationDays)) {
      continue;
    }

    const effectiveDays = linkedParticipant
      ? Number(linkedParticipant.completed_days || 0)
      : Number(f.days_completed || 0);
    if (effectiveDays < durationDays) continue;

    merged.push({
      id: f.id,
      name: linkedParticipant?.name || f.name,
      photo_url: linkedParticipant?.photo_url || f.photo_url || '',
      note: f.note || `Completed all ${durationDays} days of ${challengeTitle}!`,
      days_completed: effectiveDays,
      duration_days: durationDays,
      is_completed: true,
      challenge_id: activeChallenge?.id || f.challenge_id || null,
      challenge_title: challengeTitle,
      challenge_start_date: challengeStartDate,
      challenge_end_date: lastChallengeDate,
      participant_id: linkedParticipant?.id || f.participant_id || null,
      is_manual: true
    });
  }

  const existingNames = new Set(merged.map((m) => m.name.trim().toLowerCase()));
  const existingPartIds = new Set(merged.filter((m) => m.participant_id).map((m) => Number(m.participant_id)));

  for (const p of autoCompleted) {
    if (!existingPartIds.has(Number(p.id)) && !existingNames.has(p.name.trim().toLowerCase())) {
      merged.push({
        id: `auto-${p.id}`,
        name: p.name,
        photo_url: p.photo_url || '',
        note: `Completed all ${durationDays} days of ${challengeTitle}!`,
        days_completed: Number(p.completed_days || durationDays),
        duration_days: durationDays,
        is_completed: true,
        challenge_id: activeChallenge?.id || null,
        challenge_title: challengeTitle,
        challenge_start_date: challengeStartDate,
        challenge_end_date: lastChallengeDate,
        participant_id: p.id,
        is_manual: false
      });
    }
  }

  // Always auto-rank finishers by completed days descending (1st, 2nd, 3rd...)
  merged.sort((a, b) => Number(b.days_completed || 0) - Number(a.days_completed || 0));
  const rankedFinishers = merged.map((f, index) => ({ ...f, rank: index + 1 }));

  const closestParticipants = (leaderboard.participants || [])
    .filter((p) => Number(p.completed_days || 0) > 0 && Number(p.completed_days || 0) < durationDays)
    .sort((a, b) => b.completed_days - a.completed_days)
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      name: p.name,
      photo_url: p.photo_url || '',
      completed_days: Number(p.completed_days || 0)
    }));

  return {
    enabled,
    isChallengeCompleted,
    challengeId: activeChallenge?.id || null,
    challengeTitle,
    challengeStartDate,
    durationDays,
    challengeEndDate: lastChallengeDate,
    allChallenges: leaderboard.allChallenges || [],
    title,
    message,
    // Public finishers are only shown after the challenge completes its full duration (and only completed participants)
    finishers: isChallengeCompleted ? rankedFinishers : [],
    allFinishersPreview: rankedFinishers,
    manualFinishers,
    closestParticipants
  };
}

router.get('/finishers-poster', async (req, res) => {
  try {
    const cid = req.query.challengeId ? Number(req.query.challengeId) : null;
    const payload = await build30DayPosterPayload(cid);
    res.json(payload);
  } catch (err) {
    console.error('Get 30-day finishers poster error:', err);
    res.status(500).json({ error: 'Failed to load 30-day finishers poster.' });
  }
});

router.put('/finishers-poster/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { enabled, title, message } = req.body || {};
    const pairs = [];
    if (enabled !== undefined) pairs.push(['challenge_30day_poster_enabled', String(Boolean(enabled))]);
    if (title !== undefined) pairs.push(['challenge_30day_poster_title', String(title).trim()]);
    if (message !== undefined) pairs.push(['challenge_30day_poster_message', String(message).trim()]);

    for (const [k, v] of pairs) {
      await runSql(
        'INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
        [k, v]
      );
    }
    res.json(await build30DayPosterPayload());
  } catch (err) {
    console.error('Update 30-day poster settings error:', err);
    res.status(500).json({ error: 'Failed to update 30-day poster settings.' });
  }
});

router.post('/finishers-poster/sync', requireAuth, requireAdmin, async (req, res) => {
  try {
    const leaderboard = await buildLeaderboardPayload(true);
    const durationDays = Math.max(1, Number(leaderboard.challenge?.duration_days || 30));
    const qualified = (leaderboard.participants || []).filter(
      (p) => Number(p.completed_days || 0) >= durationDays
    );
    let addedCount = 0;
    for (const p of qualified) {
      const exists = await queryOne(
        'SELECT id FROM challenge_30day_finishers WHERE participant_id = ? OR LOWER(name) = ?',
        [p.id, p.name.trim().toLowerCase()]
      );
      if (!exists) {
        await runSql(
          `INSERT INTO challenge_30day_finishers (name, photo_url, note, days_completed, participant_id)
           VALUES (?, ?, ?, ?, ?)`,
          [
            p.name.trim(),
            p.photo_url || '',
            'Completed all 30 days with unstoppable consistency!',
            Number(p.completed_days || 30),
            p.id
          ]
        );
        addedCount += 1;
      }
    }
    res.json({ synced: true, addedCount, ...(await build30DayPosterPayload()) });
  } catch (err) {
    console.error('Sync 30-day finishers error:', err);
    res.status(500).json({ error: 'Failed to sync 30-day finishers.' });
  }
});

router.post('/finishers-poster/finishers', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, photo_url = '', note = '', days_completed = 30 } = req.body || {};
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Finisher name is required.' });
    }
    const { lastInsertRowid } = await runSql(
      `INSERT INTO challenge_30day_finishers (name, photo_url, note, days_completed)
       VALUES (?, ?, ?, ?)`,
      [
        cleanName,
        String(photo_url || '').trim(),
        String(note || '').trim() || 'Completed all 30 days with unstoppable consistency!',
        Math.max(1, Number(days_completed || 30))
      ]
    );
    const created = await queryOne('SELECT * FROM challenge_30day_finishers WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ finisher: created, ...(await build30DayPosterPayload()) });
  } catch (err) {
    console.error('Add 30-day finisher error:', err);
    res.status(500).json({ error: 'Failed to add finisher.' });
  }
});

router.put('/finishers-poster/finishers/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM challenge_30day_finishers WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Finisher entry not found.' });
    }
    const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    if (!nextName) return res.status(400).json({ error: 'Finisher name cannot be empty.' });
    const nextPhoto = req.body?.photo_url !== undefined ? String(req.body.photo_url).trim() : existing.photo_url;
    const nextNote = req.body?.note !== undefined ? String(req.body.note).trim() : existing.note;
    const nextDays =
      req.body?.days_completed !== undefined ? Math.max(1, Number(req.body.days_completed)) : existing.days_completed;

    await runSql(
      'UPDATE challenge_30day_finishers SET name = ?, photo_url = ?, note = ?, days_completed = ? WHERE id = ?',
      [nextName, nextPhoto, nextNote, nextDays, id]
    );
    const updated = await queryOne('SELECT * FROM challenge_30day_finishers WHERE id = ?', [id]);
    res.json({ finisher: updated, ...(await build30DayPosterPayload()) });
  } catch (err) {
    console.error('Update 30-day finisher error:', err);
    res.status(500).json({ error: 'Failed to update finisher.' });
  }
});

router.delete('/finishers-poster/finishers/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM challenge_30day_finishers WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Finisher entry not found.' });
    }
    await runSql('DELETE FROM challenge_30day_finishers WHERE id = ?', [id]);
    res.json({ deleted: true, id, ...(await build30DayPosterPayload()) });
  } catch (err) {
    console.error('Delete 30-day finisher error:', err);
    res.status(500).json({ error: 'Failed to delete finisher.' });
  }
});

export default router;
