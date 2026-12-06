import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let pool = null;

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'srv1992.hstgr.io',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'u467191869_fluent48596',
      password: process.env.DB_PASSWORD || 'Admin87569$',
      database: process.env.DB_NAME || 'u467191869_fluentdb',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
      timezone: 'Z',
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    });
  }
  return pool;
}

export async function saveDb() {
  // No-op for MySQL (kept for backward compatibility)
}

export async function initDb() {
  const dbPool = getPool();
  await dbPool.query('SELECT 1');

  const ddlStatements = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(191) NOT NULL,
      email VARCHAR(191) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      phone VARCHAR(64) DEFAULT '',
      role VARCHAR(32) NOT NULL DEFAULT 'student',
      streak_days INT NOT NULL DEFAULT 1,
      streak_freezes INT NOT NULL DEFAULT 2,
      last_active_date VARCHAR(32) DEFAULT '',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS courses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(191) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      title_hi VARCHAR(255) DEFAULT '',
      category VARCHAR(128) NOT NULL,
      level VARCHAR(128) NOT NULL,
      duration VARCHAR(128) NOT NULL,
      price_inr INT NOT NULL DEFAULT 0,
      original_price_inr INT NOT NULL DEFAULT 0,
      is_free TINYINT(1) NOT NULL DEFAULT 0,
      course_link TEXT,
      course_link_label VARCHAR(255) DEFAULT 'Open Course / Join Class',
      course_links_json LONGTEXT NOT NULL,
      course_images_json LONGTEXT NOT NULL,
      course_videos_json LONGTEXT NOT NULL,
      badge VARCHAR(128) DEFAULT '',
      short_desc TEXT NOT NULL,
      short_desc_hi TEXT,
      highlights_json LONGTEXT NOT NULL,
      syllabus_json LONGTEXT NOT NULL,
      outcomes_json LONGTEXT NOT NULL,
      comparison_json LONGTEXT NOT NULL,
      is_featured TINYINT(1) NOT NULL DEFAULT 0,
      is_coming_soon TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS coupons (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(64) NOT NULL UNIQUE,
      discount_percent INT NOT NULL,
      max_discount_inr INT DEFAULT 0,
      min_order_inr INT DEFAULT 0,
      description VARCHAR(255) DEFAULT '',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      expires_at VARCHAR(64) DEFAULT ''
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      order_number VARCHAR(64) NOT NULL UNIQUE,
      items_json LONGTEXT NOT NULL,
      subtotal_inr INT NOT NULL,
      discount_inr INT NOT NULL DEFAULT 0,
      coupon_code VARCHAR(64) DEFAULT '',
      total_inr INT NOT NULL,
      payment_method VARCHAR(64) NOT NULL DEFAULT 'demo_instant',
      payment_status VARCHAR(64) NOT NULL DEFAULT 'paid',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS enrollments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      course_id INT NOT NULL,
      order_id INT NULL,
      certificate_allowed TINYINT(1) NOT NULL DEFAULT 0,
      enrolled_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_enrollment_user_course (user_id, course_id),
      CONSTRAINT fk_enroll_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_enroll_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS lesson_progress (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      course_id INT NOT NULL,
      lesson_id VARCHAR(128) NOT NULL,
      completed TINYINT(1) NOT NULL DEFAULT 1,
      completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_lesson_user_course_lesson (user_id, course_id, lesson_id),
      CONSTRAINT fk_lp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_lp_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS vocab_mastery (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      word VARCHAR(128) NOT NULL,
      mastered TINYINT(1) NOT NULL DEFAULT 1,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_vocab_user_word (user_id, word),
      CONSTRAINT fk_vm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS homework_tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      course_id INT DEFAULT 0,
      task_key VARCHAR(128) NOT NULL,
      title VARCHAR(255) NOT NULL,
      completed TINYINT(1) NOT NULL DEFAULT 0,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_hw_user_key (user_id, task_key),
      CONSTRAINT fk_hw_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS practice_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type VARCHAR(32) NOT NULL,
      prompt TEXT NOT NULL,
      content LONGTEXT NOT NULL,
      metrics_json TEXT NOT NULL,
      audio_data LONGTEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_pl_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS quiz_results (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      answers_json TEXT NOT NULL,
      score INT NOT NULL,
      level VARCHAR(128) NOT NULL,
      recommended_course_id INT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS site_settings (
      \`key\` VARCHAR(128) PRIMARY KEY,
      \`value\` LONGTEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS mentors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(191) NOT NULL,
      role VARCHAR(191) NOT NULL,
      experience_years INT NOT NULL DEFAULT 5,
      bio TEXT,
      signature_text VARCHAR(191) NOT NULL,
      photo_url TEXT NOT NULL,
      display_order INT NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS student_videos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_name VARCHAR(191) NOT NULL,
      title VARCHAR(255) NOT NULL,
      course_name VARCHAR(191) DEFAULT '',
      video_url TEXT NOT NULL,
      caption TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS gallery_photos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      caption TEXT,
      tag VARCHAR(128) DEFAULT 'Campus & Live Cohorts',
      image_url TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS inquiries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      inquiry_type VARCHAR(64) NOT NULL DEFAULT 'contact',
      name VARCHAR(191) DEFAULT '',
      email VARCHAR(191) DEFAULT '',
      phone VARCHAR(64) NOT NULL,
      subject VARCHAR(255) DEFAULT '',
      course_interest VARCHAR(255) DEFAULT '',
      message TEXT,
      status VARCHAR(64) NOT NULL DEFAULT 'New',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS reviews (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(191) NOT NULL,
      role_or_course VARCHAR(191) DEFAULT '',
      rating TINYINT NOT NULL DEFAULT 5,
      review_text TEXT NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'pending',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS email_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      to_email VARCHAR(191) NOT NULL,
      subject VARCHAR(255) NOT NULL,
      order_number VARCHAR(64) DEFAULT '',
      status VARCHAR(255) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS password_resets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(191) NOT NULL,
      otp VARCHAR(32) NOT NULL,
      expires_at VARCHAR(64) NOT NULL,
      used TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS vocabulary (
      id INT AUTO_INCREMENT PRIMARY KEY,
      word VARCHAR(128) NOT NULL UNIQUE,
      pos VARCHAR(64) NOT NULL,
      phonetic VARCHAR(128) DEFAULT '',
      meaning TEXT NOT NULL,
      example TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS blogs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(191) NOT NULL UNIQUE,
      category VARCHAR(128) NOT NULL DEFAULT 'Spoken English',
      tags VARCHAR(255) DEFAULT '',
      cover_image TEXT,
      author VARCHAR(191) NOT NULL DEFAULT 'Girish Pandey',
      read_time VARCHAR(64) NOT NULL DEFAULT '4 min read',
      excerpt TEXT NOT NULL,
      content LONGTEXT NOT NULL,
      is_published TINYINT(1) NOT NULL DEFAULT 1,
      published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS blog_categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      display_order INT NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS speaking_topics (
      id INT AUTO_INCREMENT PRIMARY KEY,
      topic TEXT NOT NULL,
      category VARCHAR(128) DEFAULT 'General',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS course_categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      display_order INT NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS quiz_questions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      question TEXT NOT NULL,
      options_json LONGTEXT NOT NULL,
      is_goal TINYINT(1) NOT NULL DEFAULT 0,
      display_order INT NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS speaking_materials (
      id INT AUTO_INCREMENT PRIMARY KEY,
      heading VARCHAR(255) NOT NULL,
      description TEXT,
      pdf_url TEXT NOT NULL,
      file_path TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS material_categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      display_order INT NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS vocabulary_categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(128) NOT NULL UNIQUE,
      display_order INT NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS bin_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      item_type VARCHAR(64) NOT NULL,
      original_id INT NULL,
      title VARCHAR(255) NOT NULL,
      payload_json LONGTEXT NOT NULL,
      file_paths_json TEXT NOT NULL,
      deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS ghostchat_bans (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ip VARCHAR(64) NOT NULL UNIQUE,
      reason TEXT,
      expires_at DATETIME NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS ghostchat_ads (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      subtitle TEXT,
      cta_text VARCHAR(128) DEFAULT 'Explore Courses',
      cta_link VARCHAR(255) DEFAULT '/courses',
      badge_text VARCHAR(64) DEFAULT 'Sponsored',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS site_pages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      subtitle TEXT,
      content LONGTEXT NOT NULL,
      last_updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_by VARCHAR(191) DEFAULT 'System'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS challenges (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      start_date VARCHAR(32) NOT NULL,
      duration_days INT NOT NULL DEFAULT 30,
      is_enabled TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS challenge_participants (
      id INT AUTO_INCREMENT PRIMARY KEY,
      challenge_id INT NOT NULL,
      name VARCHAR(191) NOT NULL,
      photo_url LONGTEXT,
      daily_ticks_json LONGTEXT NOT NULL,
      completed_days INT NOT NULL DEFAULT 0,
      sort_order INT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_cp_challenge FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS filler_words (
      id INT AUTO_INCREMENT PRIMARY KEY,
      word VARCHAR(128) NOT NULL UNIQUE,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS anonymous_complaints (
      id INT AUTO_INCREMENT PRIMARY KEY,
      category VARCHAR(128) NOT NULL DEFAULT 'General',
      message TEXT NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Open',
      closed_at DATETIME NULL,
      closed_by VARCHAR(191) DEFAULT '',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS challenge_30day_finishers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(191) NOT NULL,
      photo_url LONGTEXT,
      note VARCHAR(255) DEFAULT 'Completed all 30 days with unstoppable consistency!',
      days_completed INT NOT NULL DEFAULT 30,
      participant_id INT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS wallet_transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type VARCHAR(16) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      balance_after DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      source VARCHAR(64) NOT NULL DEFAULT 'recharge',
      description VARCHAR(255) DEFAULT '',
      reference_id VARCHAR(128) DEFAULT '',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_wallet_tx_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS speaking_partner_settings (
      id INT PRIMARY KEY DEFAULT 1,
      is_free_enabled TINYINT(1) NOT NULL DEFAULT 0,
      free_trial_limit INT NOT NULL DEFAULT 5,
      pricing_mode VARCHAR(32) NOT NULL DEFAULT 'one_time_unlock',
      session_price DECIMAL(10,2) NOT NULL DEFAULT 199.00,
      unlock_price DECIMAL(10,2) NOT NULL DEFAULT 199.00,
      session_duration_mins INT NOT NULL DEFAULT 30,
      pack_messages INT NOT NULL DEFAULT 25,
      ai_provider VARCHAR(32) NOT NULL DEFAULT 'gemini',
      ai_model VARCHAR(128) NOT NULL DEFAULT 'gemini-2.0-flash',
      ai_api_key TEXT,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS speaking_partner_usage (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL UNIQUE,
      free_messages_used INT NOT NULL DEFAULT 0,
      paid_messages_remaining INT NOT NULL DEFAULT 0,
      is_unlocked TINYINT(1) NOT NULL DEFAULT 0,
      unlocked_at DATETIME NULL,
      active_pass_expires_at DATETIME NULL,
      total_sessions INT NOT NULL DEFAULT 0,
      total_messages INT NOT NULL DEFAULT 0,
      last_active_at DATETIME NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS speaking_partner_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      category VARCHAR(64) NOT NULL DEFAULT 'Daily Routine',
      style_mode VARCHAR(32) NOT NULL DEFAULT 'standard',
      level VARCHAR(32) NOT NULL DEFAULT 'Intermediate',
      user_text TEXT NOT NULL,
      has_error TINYINT(1) NOT NULL DEFAULT 0,
      corrected_text TEXT,
      correction_reason TEXT,
      ai_reply TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_sp_logs_user (user_id),
      INDEX idx_sp_logs_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  ];

  for (const ddl of ddlStatements) {
    await dbPool.query(ddl);
  }

  // Safe migrations for pre-existing MySQL tables
  const columnMigrations = [
    ['courses', 'is_free', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['courses', 'is_coming_soon', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['courses', 'course_link', 'TEXT'],
    ['courses', 'course_link_label', "VARCHAR(255) DEFAULT 'Open Course / Join Class'"],
    ['courses', 'course_links_json', 'LONGTEXT'],
    ['courses', 'course_images_json', 'LONGTEXT'],
    ['courses', 'course_videos_json', 'LONGTEXT'],
    ['enrollments', 'certificate_allowed', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['practice_logs', 'deleted_at', 'DATETIME NULL'],
    ['inquiries', 'forward_status', "VARCHAR(64) DEFAULT ''"],
    ['inquiries', 'forwarded_to', "VARCHAR(191) DEFAULT ''"],
    ['anonymous_complaints', 'admin_reply', 'TEXT'],
    ['anonymous_complaints', 'replied_at', 'DATETIME NULL'],
    ['anonymous_complaints', 'replied_by', "VARCHAR(191) DEFAULT ''"],
    ['challenges', 'description', 'TEXT'],
    ['challenges', 'congrats_enabled', 'TINYINT(1) NOT NULL DEFAULT 1'],
    ['challenges', 'congrats_title', "VARCHAR(255) DEFAULT ''"],
    ['challenges', 'congrats_message', 'TEXT'],
    ['challenge_30day_finishers', 'challenge_id', 'INT NULL'],
    ['blogs', 'title_hi', "VARCHAR(255) DEFAULT ''"],
    ['blogs', 'excerpt_hi', 'TEXT'],
    ['blogs', 'content_hi', 'LONGTEXT'],
    ['users', 'wallet_balance', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00'],
    ['speaking_partner_settings', 'unlock_price', 'DECIMAL(10,2) NOT NULL DEFAULT 199.00'],
    ['speaking_partner_settings', 'free_trial_minutes', 'INT NOT NULL DEFAULT 5'],
    ['speaking_partner_settings', 'plan_duration_days', 'INT NOT NULL DEFAULT 180'],
    ['speaking_partner_settings', 'tts_api_key', 'TEXT'],
    ['speaking_partner_usage', 'is_unlocked', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['speaking_partner_usage', 'unlocked_at', 'DATETIME NULL'],
    ['speaking_partner_usage', 'subscription_expires_at', 'DATETIME NULL'],
    ['speaking_partner_usage', 'trial_started_at', 'DATETIME NULL'],
    ['speaking_partner_logs', 'level', "VARCHAR(32) NOT NULL DEFAULT 'Intermediate'"],
    ['speaking_partner_logs', 'suggestion_text', 'TEXT'],
    ['speaking_materials', 'pdf_data', 'LONGTEXT'],
    ['speaking_materials', 'category', "VARCHAR(128) NOT NULL DEFAULT 'General'"],
    ['vocabulary', 'category', "VARCHAR(128) NOT NULL DEFAULT 'General'"],
    ['vocabulary', 'meaning_hi', 'TEXT'],
    ['vocabulary', 'example_hi', 'TEXT'],
    ['vocabulary', 'card_type', "VARCHAR(32) NOT NULL DEFAULT 'vocabulary'"]
  ];

  for (const [tableName, colName, colDef] of columnMigrations) {
    const [cols] = await dbPool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [tableName, colName]
    );
    if (cols.length === 0) {
      await dbPool.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${colName}\` ${colDef}`);
    }
  }

  // Seed default filler words if empty
  const [fwCount] = await dbPool.query('SELECT COUNT(*) AS cnt FROM filler_words');
  if (Number(fwCount[0]?.cnt || 0) === 0) {
    const defaults = [
      'at the end of the day',
      'you know',
      'i mean',
      'kind of',
      'sort of',
      'um',
      'uh',
      'er',
      'ah',
      'like',
      'actually',
      'basically',
      'literally',
      'so',
      'well',
      'right',
      'okay',
      'hmm',
      'mhm'
    ];
    for (const w of defaults) {
      await dbPool.query('INSERT IGNORE INTO filler_words (word, is_active) VALUES (?, 1)', [w]);
    }
  }

  return dbPool;
}

export async function queryAll(sql, params = []) {
  const dbPool = getPool();
  const [rows] = await dbPool.query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function runSql(sql, params = []) {
  const dbPool = getPool();
  const [result] = await dbPool.query(sql, params);
  return {
    lastInsertRowid: result.insertId ?? null,
    affectedRows: result.affectedRows ?? 0
  };
}

export async function withTransaction(fn) {
  const conn = await getPool().getConnection();
  await conn.beginTransaction();
  const txHelpers = {
    queryAll: async (sql, params = []) => {
      const [rows] = await conn.query(sql, params);
      return rows;
    },
    queryOne: async (sql, params = []) => {
      const [rows] = await conn.query(sql, params);
      return rows.length > 0 ? rows[0] : null;
    },
    runSql: async (sql, params = []) => {
      const [result] = await conn.query(sql, params);
      return {
        lastInsertRowid: result.insertId ?? null,
        affectedRows: result.affectedRows ?? 0
      };
    }
  };
  try {
    const out = await fn(txHelpers);
    await conn.commit();
    return out;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
