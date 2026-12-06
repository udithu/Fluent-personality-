const STORAGE_KEY = 'fp_daily_streak_v1';

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayDiff(fromIso, toIso) {
  if (!fromIso || !toIso) return 999;
  const a = new Date(`${fromIso}T00:00:00`);
  const b = new Date(`${toIso}T00:00:00`);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function getPracticeStreak(userStreakDays = 0) {
  let stored = { count: 0, lastDate: '' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = { count: 0, lastDate: '' };
  }

  const today = todayIso();
  const diff = dayDiff(stored.lastDate, today);
  const localCount = diff <= 1 ? Number(stored.count || 0) : 0;
  const practicedToday = stored.lastDate === today;
  const count = Math.max(localCount, Number(userStreakDays || 0));

  return {
    count,
    practicedToday
  };
}

export function recordPracticeActivity(userStreakDays = 0) {
  const today = todayIso();
  let stored = { count: 0, lastDate: '' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = { count: 0, lastDate: '' };
  }

  let nextCount = Number(stored.count || 0);
  if (stored.lastDate === today) {
    nextCount = Math.max(1, nextCount);
  } else if (dayDiff(stored.lastDate, today) === 1) {
    nextCount = nextCount + 1;
  } else {
    nextCount = 1;
  }

  const finalCount = Math.max(nextCount, Number(userStreakDays || 0));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ count: finalCount, lastDate: today }));
  } catch {
    // ignore storage quota errors
  }

  return {
    count: finalCount,
    practicedToday: true
  };
}
