import fs from 'fs';
import path from 'path';
import initSqlJs from 'sql.js';
import dotenv from 'dotenv';
import { closeDb, getPool, initDb } from '../src/db.js';

dotenv.config();

const sqlitePath = path.resolve(process.cwd(), process.env.SQLITE_DB_PATH || './data/fluent_personality.db');

const TABLES_IN_ORDER = [
  { name: 'users', columns: ['id', 'name', 'email', 'password_hash', 'phone', 'role', 'streak_days', 'streak_freezes', 'last_active_date', 'created_at'] },
  { name: 'course_categories', columns: ['id', 'name', 'display_order', 'created_at'] },
  {
    name: 'courses',
    columns: [
      'id', 'slug', 'title', 'title_hi', 'category', 'level', 'duration', 'price_inr', 'original_price_inr',
      'is_free', 'course_link', 'course_link_label', 'course_links_json', 'course_images_json', 'course_videos_json',
      'badge', 'short_desc', 'short_desc_hi', 'highlights_json', 'syllabus_json', 'outcomes_json', 'comparison_json',
      'is_featured', 'created_at'
    ]
  },
  { name: 'coupons', columns: ['id', 'code', 'discount_percent', 'max_discount_inr', 'min_order_inr', 'description', 'is_active', 'expires_at'] },
  { name: 'orders', columns: ['id', 'user_id', 'order_number', 'items_json', 'subtotal_inr', 'discount_inr', 'coupon_code', 'total_inr', 'payment_method', 'payment_status', 'created_at'] },
  { name: 'enrollments', columns: ['id', 'user_id', 'course_id', 'order_id', 'certificate_allowed', 'enrolled_at'] },
  { name: 'lesson_progress', columns: ['id', 'user_id', 'course_id', 'lesson_id', 'completed', 'completed_at'] },
  { name: 'vocab_mastery', columns: ['id', 'user_id', 'word', 'mastered', 'updated_at'] },
  { name: 'homework_tasks', columns: ['id', 'user_id', 'course_id', 'task_key', 'title', 'completed', 'updated_at'] },
  { name: 'practice_logs', columns: ['id', 'user_id', 'type', 'prompt', 'content', 'metrics_json', 'audio_data', 'created_at'] },
  { name: 'quiz_results', columns: ['id', 'user_id', 'answers_json', 'score', 'level', 'recommended_course_id', 'created_at'] },
  { name: 'site_settings', columns: ['key', 'value'], isKeyValue: true },
  { name: 'mentors', columns: ['id', 'name', 'role', 'experience_years', 'bio', 'signature_text', 'photo_url', 'display_order'] },
  { name: 'student_videos', columns: ['id', 'student_name', 'title', 'course_name', 'video_url', 'caption', 'created_at'] },
  { name: 'gallery_photos', columns: ['id', 'title', 'caption', 'tag', 'image_url', 'created_at'] },
  { name: 'inquiries', columns: ['id', 'inquiry_type', 'name', 'email', 'phone', 'subject', 'course_interest', 'message', 'status', 'created_at'] },
  { name: 'email_logs', columns: ['id', 'to_email', 'subject', 'order_number', 'status', 'created_at'] },
  { name: 'password_resets', columns: ['id', 'email', 'otp', 'expires_at', 'used', 'created_at'] },
  { name: 'vocabulary', columns: ['id', 'word', 'pos', 'phonetic', 'meaning', 'example', 'created_at'] },
  { name: 'blogs', columns: ['id', 'title', 'slug', 'category', 'tags', 'cover_image', 'author', 'read_time', 'excerpt', 'content', 'is_published', 'published_at', 'created_at'] },
  { name: 'speaking_topics', columns: ['id', 'topic', 'category', 'created_at'] },
  { name: 'quiz_questions', columns: ['id', 'question', 'options_json', 'is_goal', 'display_order', 'created_at'] },
  { name: 'speaking_materials', columns: ['id', 'heading', 'description', 'pdf_url', 'file_path', 'created_at'] },
  { name: 'bin_items', columns: ['id', 'item_type', 'original_id', 'title', 'payload_json', 'file_paths_json', 'deleted_at'] },
  { name: 'ghostchat_bans', columns: ['id', 'ip', 'reason', 'expires_at', 'created_at'] },
  { name: 'ghostchat_ads', columns: ['id', 'title', 'subtitle', 'cta_text', 'cta_link', 'badge_text', 'is_active', 'created_at'] }
];

function readSqliteTable(sqliteDb, tableName) {
  const tableCheck = sqliteDb.exec(`SELECT name FROM sqlite_master WHERE type='table' AND name='${tableName}'`);
  if (!tableCheck.length || !tableCheck[0].values.length) {
    return [];
  }
  const stmt = sqliteDb.prepare(`SELECT * FROM ${tableName}`);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

async function migrate() {
  if (!fs.existsSync(sqlitePath)) {
    throw new Error(`SQLite database file not found at: ${sqlitePath}`);
  }

  console.log(`Reading SQLite database: ${sqlitePath}`);
  const SQL = await initSqlJs();
  const sqliteDb = new SQL.Database(fs.readFileSync(sqlitePath));

  console.log(`Connecting to MySQL (${process.env.DB_HOST || 'srv1992.hstgr.io'} / ${process.env.DB_NAME || 'u467191869_fluentdb'})...`);
  await initDb();
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    console.log('\nTable Migration Summary:');
    console.log('-------------------------------------------------------------------');

    for (const table of TABLES_IN_ORDER) {
      const sqliteRows = readSqliteTable(sqliteDb, table.name);
      const [[beforeRow]] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${table.name}\``);
      const beforeCount = Number(beforeRow.cnt || 0);

      if (sqliteRows.length > 0) {
        const availableCols = table.columns.filter((col) =>
          Object.prototype.hasOwnProperty.call(sqliteRows[0], col)
        );
        const colListSql = availableCols.map((c) => `\`${c}\``).join(', ');
        const placeholders = availableCols.map(() => '?').join(', ');

        const insertSql = table.isKeyValue
          ? `INSERT IGNORE INTO \`${table.name}\` (${colListSql}) VALUES (${placeholders})`
          : `INSERT IGNORE INTO \`${table.name}\` (${colListSql}) VALUES (${placeholders})`;

        for (const row of sqliteRows) {
          const vals = availableCols.map((col) => (row[col] === undefined ? null : row[col]));
          await conn.query(insertSql, vals);
        }
      }

      const [[afterRow]] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${table.name}\``);
      const afterCount = Number(afterRow.cnt || 0);

      console.log(
        `${table.name.padEnd(22)} | SQLite: ${String(sqliteRows.length).padStart(4)} | MySQL before: ${String(beforeCount).padStart(4)} | MySQL after: ${String(afterCount).padStart(4)}`
      );
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('-------------------------------------------------------------------');
    console.log('SQLite -> MySQL migration completed cleanly.');
  } finally {
    conn.release();
    sqliteDb.close();
    await closeDb();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
