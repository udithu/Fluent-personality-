import express from 'express';
import bcrypt from 'bcryptjs';
import { queryOne, runSql } from '../db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { sendPasswordResetOtpEmail } from '../services/emailService.js';

const router = express.Router();

// Lightweight sliding-window rate limiter to protect auth & OTP endpoints
const rateBuckets = new Map();
function createRateLimiter({ windowMs, max, keyPrefix }) {
  return (req, res, next) => {
    const ip =
      String(req.headers['x-forwarded-for'] || req.ip || req.socket?.remoteAddress || 'unknown')
        .split(',')[0]
        .trim();
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const cutoff = now - windowMs;
    const prev = rateBuckets.get(key) || [];
    const recent = prev.filter((ts) => ts > cutoff);
    if (recent.length >= max) {
      return res.status(429).json({
        error: 'Too many attempts. Please wait a few minutes and try again.'
      });
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    if (rateBuckets.size > 5000) {
      for (const [k, list] of rateBuckets.entries()) {
        if (!list.length || list[list.length - 1] <= cutoff) rateBuckets.delete(k);
      }
    }
    return next();
  };
}

const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 12, keyPrefix: 'login' });
const registerLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 8, keyPrefix: 'register' });
const forgotLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 6, keyPrefix: 'forgot' });
const resetLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: 'reset' });

router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { name, email, password, phone = '' } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const today = new Date().toISOString().slice(0, 10);
    const { lastInsertRowid } = await runSql(
      `INSERT INTO users (name, email, password_hash, phone, role, streak_days, streak_freezes, last_active_date)
       VALUES (?, ?, ?, ?, 'student', 1, 2, ?)`,
      [String(name).trim(), cleanEmail, passwordHash, String(phone).trim(), today]
    );

    // Seed starter homework tasks for new learners
    const starterTasks = [
      ['hw-1', 'Record a 60-second self-introduction in the Speaking Lab'],
      ['hw-2', 'Draft 1 professional email in the Writing Studio'],
      ['hw-3', 'Master 5 vocabulary flip cards']
    ];
    for (const [key, title] of starterTasks) {
      await runSql(
        'INSERT IGNORE INTO homework_tasks (user_id, course_id, task_key, title, completed) VALUES (?, 0, ?, ?, 0)',
        [lastInsertRowid, key, title]
      );
    }

    const user = await queryOne(
      'SELECT id, name, email, phone, role, streak_days, streak_freezes, last_active_date, created_at FROM users WHERE id = ?',
      [lastInsertRowid]
    );
    const token = signToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to register account.' });
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const userRow = await queryOne('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Update daily streak if new day
    const today = new Date().toISOString().slice(0, 10);
    if (userRow.last_active_date && userRow.last_active_date !== today) {
      const prev = new Date(userRow.last_active_date);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      let nextStreak = userRow.streak_days;
      if (diffDays === 1) {
        nextStreak += 1;
      } else if (diffDays > 1) {
        nextStreak = 1;
      }
      await runSql('UPDATE users SET streak_days = ?, last_active_date = ? WHERE id = ?', [
        nextStreak,
        today,
        userRow.id
      ]);
    } else if (!userRow.last_active_date) {
      await runSql('UPDATE users SET last_active_date = ? WHERE id = ?', [today, userRow.id]);
    }

    const user = await queryOne(
      'SELECT id, name, email, phone, role, streak_days, streak_freezes, last_active_date, created_at FROM users WHERE id = ?',
      [userRow.id]
    );
    const token = signToken(user);
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to log in.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post('/forgot-password', forgotLimiter, async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || !String(email).trim()) {
      return res.status(400).json({ error: 'Please enter your registered email address.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const user = await queryOne('SELECT id, name, email, role FROM users WHERE email = ?', [cleanEmail]);
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email address.' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await runSql('UPDATE password_resets SET used = 1 WHERE email = ? AND used = 0', [cleanEmail]);
    await runSql('INSERT INTO password_resets (email, otp, expires_at, used) VALUES (?, ?, ?, 0)', [
      cleanEmail,
      otp,
      expiresAt
    ]);

    console.log(`[Password Reset OTP] Email: ${cleanEmail} | OTP: ${otp}`);
    const emailResult = await sendPasswordResetOtpEmail({ user, otp });

    res.json({
      ok: true,
      emailSent: Boolean(emailResult.sent),
      message: emailResult.sent
        ? `A 6-digit OTP has been sent to ${cleanEmail} (valid for 15 minutes).`
        : `OTP generated for ${cleanEmail} (valid for 15 minutes). Note: Email delivery is currently unavailable — please check Admin SMTP settings.`,
      devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
});

router.post('/reset-password', resetLimiter, async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {};
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const resetRow = await queryOne(
      'SELECT * FROM password_resets WHERE email = ? AND otp = ? AND used = 0 ORDER BY id DESC LIMIT 1',
      [cleanEmail, String(otp).trim()]
    );

    if (!resetRow) {
      return res.status(400).json({ error: 'Invalid or already used OTP code.' });
    }
    if (new Date(resetRow.expires_at) < new Date()) {
      return res.status(400).json({ error: 'This OTP has expired. Please request a new one.' });
    }

    const newHash = bcrypt.hashSync(String(newPassword), 10);
    await runSql('UPDATE users SET password_hash = ? WHERE email = ?', [newHash, cleanEmail]);
    await runSql('UPDATE password_resets SET used = 1 WHERE id = ?', [resetRow.id]);

    res.json({
      ok: true,
      message: 'Password has been reset successfully. You can now log in with your new password.'
    });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

export default router;
