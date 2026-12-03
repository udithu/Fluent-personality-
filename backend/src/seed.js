import bcrypt from 'bcryptjs';
import { initDb, queryOne, runSql, saveDb } from './db.js';

export const SEED_COURSES = [
  {
    slug: 'free-spoken-english-starter',
    title: '7-Day Spoken English Confidence Starter (Free)',
    title_hi: '7-Day Spoken English Confidence Starter (Bilkul Free)',
    category: 'Spoken English',
    level: 'Beginner Friendly',
    duration: '7 Days • 7 Guided Video & Speaking Drills',
    price_inr: 0,
    original_price_inr: 999,
    is_free: 1,
    badge: 'FREE • Instant Access',
    short_desc:
      'Start speaking without hesitation in 7 days! Learn how to stop translating in your head and build daily English speaking momentum for free.',
    short_desc_hi:
      '7 din mein bina jhijhak English bolna shuru karein — bilkul free starter course aur daily speaking drills ke saath.',
    highlights: [
      '100% Free instant enrollment — no card required',
      'Think-in-English 5-minute morning speaking routine',
      'Top 30 daily conversation starters & polite phrases',
      'Includes verified starter completion badge'
    ],
    outcomes: [
      'Break your initial hesitation in 7 days',
      'Introduce yourself smoothly in 60 seconds',
      'Build a daily English speaking habit'
    ],
    is_featured: 1,
    syllabus: [
      {
        moduleId: 'free-sem-1',
        title: 'Module 1: Breaking the Fear of Speaking',
        lessons: [
          { id: 'fsem-1-1', title: 'Why Hesitation Happens & How to Fix It Today', duration: '12 min' },
          { id: 'fsem-1-2', title: '30 High-Frequency Daily Conversation Starters', duration: '15 min' },
          { id: 'fsem-1-3', title: 'Your First 60-Second Self-Introduction Drill', duration: '14 min' }
        ]
      }
    ]
  },
  {
    slug: 'spoken-english-mastery',
    title: 'Spoken English Mastery: Speak Without Hesitation',
    title_hi: 'Spoken English Mastery: Bina Jhijhak English Bolein',
    category: 'Spoken English',
    level: 'Beginner to Intermediate',
    duration: '8 Weeks • 32 Live & Recorded Lessons',
    price_inr: 2999,
    original_price_inr: 4999,
    is_free: 0,
    badge: 'Bestseller',
    short_desc:
      'Break translation habits, think directly in English, and speak naturally in daily conversations, meetings, and social settings.',
    short_desc_hi:
      'Hindi-to-English translate karna band karein, seedhe English mein sochein aur daily life aur office mein confidently bolein.',
    highlights: [
      'Think-in-English mental frameworks (no word-by-word translation)',
      'Daily 15-min guided speaking drills & pronunciation labs',
      'Filler-word elimination & natural sentence pacing',
      'Weekly live speaking circles with mentor feedback'
    ],
    outcomes: [
      'Hold 10+ minute spontaneous conversations without freezing',
      'Reduce "um/uh" filler words by over 60% in 8 weeks',
      'Master everyday idioms, polite requests, and small talk'
    ],
    is_featured: 1,
    syllabus: [
      {
        moduleId: 'sem-m1',
        title: 'Module 1: Breaking the Translation Barrier',
        lessons: [
          { id: 'sem-1-1', title: 'Why You Freeze While Speaking & How to Reset', duration: '18 min' },
          { id: 'sem-1-2', title: 'Thinking in Visual Chunks Instead of Native Grammar', duration: '24 min' },
          { id: 'sem-1-3', title: 'High-Frequency Sentence Starters for Instant Flow', duration: '22 min' }
        ]
      },
      {
        moduleId: 'sem-m2',
        title: 'Module 2: Natural Rhythm, Stress & Clarity',
        lessons: [
          { id: 'sem-2-1', title: 'Syllable Stress & Sounding Clear Naturally', duration: '26 min' },
          { id: 'sem-2-2', title: 'Eliminating Filler Words (Um, Like, Actually)', duration: '20 min' },
          { id: 'sem-2-3', title: '60-Second Impromptu Speaking Challenge', duration: '30 min' }
        ]
      },
      {
        moduleId: 'sem-m3',
        title: 'Module 3: Real-World Conversations & Workplace Fluency',
        lessons: [
          { id: 'sem-3-1', title: 'Handling Small Talk, Phone Calls & Introductions', duration: '25 min' },
          { id: 'sem-3-2', title: 'Expressing Opinions, Agreeing & Disagreeing Politely', duration: '28 min' },
          { id: 'sem-3-3', title: 'Final Fluency Assessment & Certification', duration: '35 min' }
        ]
      }
    ]
  },
  {
    slug: 'free-business-email-essentials',
    title: 'Corporate Email & Clarity Essentials (Free Workshop)',
    title_hi: 'Corporate Email & Clarity Essentials (Free Workshop)',
    category: 'English Writing',
    level: 'All Levels',
    duration: '3 Days • 6 Practical Templates',
    price_inr: 0,
    original_price_inr: 799,
    is_free: 1,
    badge: 'FREE • Workshop',
    short_desc:
      'Learn the BLUF email framework and fix the 10 most common workplace grammar & tone mistakes for free.',
    short_desc_hi:
      'BLUF email framework seekhein aur office writing ki 10 sabse common mistakes ko turant fix karein — bilkul free.',
    highlights: [
      '100% Free enrollment with downloadable templates',
      'The BLUF (Bottom Line Up Front) email structure',
      'Polite follow-up & meeting recap templates'
    ],
    outcomes: [
      'Write clear, respectful emails in under 3 minutes',
      'Avoid common preposition and tense slips'
    ],
    is_featured: 0,
    syllabus: [
      {
        moduleId: 'free-w-1',
        title: 'Module 1: Instant Email Clarity',
        lessons: [
          { id: 'fw-1-1', title: 'The BLUF Principle for Busy Readers', duration: '15 min' },
          { id: 'fw-1-2', title: '10 Common Workplace Grammar Fixes', duration: '18 min' }
        ]
      }
    ]
  },
  {
    slug: 'professional-english-writing',
    title: 'Professional English Writing & Email Etiquette',
    title_hi: 'Professional Email, Reports & Business Writing',
    category: 'English Writing',
    level: 'All Levels',
    duration: '6 Weeks • 22 Lessons',
    price_inr: 2499,
    original_price_inr: 3999,
    is_free: 0,
    badge: 'Career Essential',
    short_desc:
      'Write crisp, persuasive emails, Slack/Teams messages, LinkedIn posts, and executive reports without grammatical slips.',
    short_desc_hi:
      'Bina grammar mistakes ke clear aur impactful emails, Slack messages aur reports likhna seekhein.',
    highlights: [
      '50+ ready-to-use corporate email & follow-up templates',
      'Tone calibration: polite, assertive, apologetic, and persuasive',
      'Common Indian-English grammar traps & instant fixes',
      'Weekly writing assignments with line-by-line edits'
    ],
    outcomes: [
      'Cut email drafting time in half with proven structures',
      'Eliminate tense, preposition, and article errors',
      'Write high-clarity proposals and status updates'
    ],
    is_featured: 1,
    syllabus: [
      {
        moduleId: 'pew-m1',
        title: 'Module 1: Clarity & Conciseness Foundations',
        lessons: [
          { id: 'pew-1-1', title: 'The BLUF Principle (Bottom Line Up Front)', duration: '20 min' },
          { id: 'pew-1-2', title: 'Fixing Top 15 Workplace Grammar Mistakes', duration: '26 min' }
        ]
      },
      {
        moduleId: 'pew-m2',
        title: 'Module 2: Emails, Proposals & Tone Control',
        lessons: [
          { id: 'pew-2-1', title: 'Cold Outreach, Follow-Ups & Saying No Gracefully', duration: '24 min' },
          { id: 'pew-2-2', title: 'Editing Your Own Drafts Like a Senior Editor', duration: '22 min' }
        ]
      }
    ]
  },
  {
    slug: 'charisma-personality-public-speaking',
    title: 'Charisma, Body Language & Public Speaking',
    title_hi: 'Personality Development, Body Language & Stage Confidence',
    category: 'Communication & Personality',
    level: 'All Levels',
    duration: '8 Weeks • 30 Lessons',
    price_inr: 3499,
    original_price_inr: 5999,
    is_free: 0,
    badge: 'Most Popular',
    short_desc:
      'Transform how people perceive you: master posture, eye contact, stage presence, active listening, and magnetic conversation skills.',
    short_desc_hi:
      'Apni body language, eye contact, stage confidence aur magnetic personality ko next level par le jaayein.',
    highlights: [
      'Body language, posture & micro-expression mastery',
      'Overcoming stage fright & camera shyness permanently',
      'Networking, charisma & empathetic listening frameworks',
      'Video self-review challenges with coach scorecards'
    ],
    outcomes: [
      'Walk into any room or Zoom call with calm authority',
      'Deliver memorable 5-minute talks without reading notes',
      'Build instant rapport in interviews and networking events'
    ],
    is_featured: 1,
    syllabus: [
      {
        moduleId: 'cpp-m1',
        title: 'Module 1: Presence, Mindset & Non-Verbal Mastery',
        lessons: [
          { id: 'cpp-1-1', title: 'The Psychology of Self-Confidence & Posture', duration: '24 min' },
          { id: 'cpp-1-2', title: 'Eye Contact, Gestures & Camera Framing', duration: '22 min' }
        ]
      },
      {
        moduleId: 'cpp-m2',
        title: 'Module 2: Stage Craft & Social Magnetism',
        lessons: [
          { id: 'cpp-2-1', title: 'Opening Hooks That Capture Attention in 10 Seconds', duration: '26 min' },
          { id: 'cpp-2-2', title: 'Active Listening & Conversational Charisma', duration: '24 min' },
          { id: 'cpp-2-3', title: 'Final Keynote Showcase', duration: '40 min' }
        ]
      }
    ]
  },
  {
    slug: 'interview-cracking-gd-pro',
    title: 'Interview Cracking & Group Discussion Pro',
    title_hi: 'Job Interviews & Group Discussion Mastery',
    category: 'Communication & Personality',
    level: 'Students & Job Seekers',
    duration: '4 Weeks • 18 Lessons',
    price_inr: 2299,
    original_price_inr: 3999,
    is_free: 0,
    badge: 'Placement Ready',
    short_desc:
      'Ace HR & behavioral interviews, structure winning "Tell me about yourself" pitches, and stand out respectfully in Group Discussions.',
    short_desc_hi:
      'HR interviews, "Tell me about yourself" pitch aur Group Discussions mein standout perform karein.',
    highlights: [
      'STAR method behavioral answer bank (25+ top questions)',
      'GD entry, moderation & summarization tactics',
      'Salary negotiation & confident closing questions',
      '2 Mock Interviews with detailed scorecards'
    ],
    outcomes: [
      'Deliver a crisp 90-second self-introduction',
      'Speak assertively in GDs without interrupting others',
      'Handle weakness, gap-year, and salary questions smoothly'
    ],
    is_featured: 0,
    syllabus: [
      {
        moduleId: 'igd-m1',
        title: 'Module 1: Winning Self-Introductions & STAR Answers',
        lessons: [
          { id: 'igd-1-1', title: 'Crafting Your 90-Second Career Story', duration: '20 min' },
          { id: 'igd-1-2', title: 'Answering Behavioral Questions Using STAR', duration: '25 min' }
        ]
      },
      {
        moduleId: 'igd-m2',
        title: 'Module 2: Group Discussions & Negotiation',
        lessons: [
          { id: 'igd-2-1', title: 'How to Enter, Steer & Conclude Any GD', duration: '24 min' },
          { id: 'igd-2-2', title: 'Mock Interview & Final Readiness Audit', duration: '30 min' }
        ]
      }
    ]
  },
  {
    slug: 'complete-fluency-trio-combo',
    title: 'Complete Fluency Trio (Speaking + Writing + Personality)',
    title_hi: 'All-in-One Trio: Spoken + Writing + Personality',
    category: 'Value Combos',
    level: 'All-in-One Flagship',
    duration: '16 Weeks • 84 Lessons + 1-on-1 Coaching',
    price_inr: 5999,
    original_price_inr: 11499,
    is_free: 0,
    badge: 'Save 48% • Best Value',
    short_desc:
      'Our flagship transformation bundle combining Spoken English Mastery, Professional Writing, and Charisma & Public Speaking with priority 1-on-1 mentorship.',
    short_desc_hi:
      'Hamara complete flagship bundle — Speaking, Writing aur Personality Development ek saath, 48% savings aur 1-on-1 mentorship ke saath.',
    highlights: [
      'Full access to all 3 flagship tracks (84+ lessons)',
      '4 Private 1-on-1 coaching & feedback sessions',
      'Priority writing & speaking lab evaluations',
      '3 Verified Certificates + Master Portfolio Diploma'
    ],
    outcomes: [
      'Complete 360-degree transformation in speaking, writing & presence',
      'Lifetime access to templates, vocab decks & practice labs'
    ],
    is_featured: 1,
    syllabus: [
      {
        moduleId: 'cft-m1',
        title: 'Phase 1: Spoken English & Thinking Fluency (Weeks 1–6)',
        lessons: [
          { id: 'cft-1-1', title: 'Fluency Baseline Assessment & Mindset Reset', duration: '25 min' },
          { id: 'cft-1-2', title: 'Spontaneous Speaking & Filler Elimination', duration: '30 min' }
        ]
      },
      {
        moduleId: 'cft-m2',
        title: 'Phase 2: Professional Writing & Grammar Precision (Weeks 7–11)',
        lessons: [
          { id: 'cft-2-1', title: 'Crisp Business Emails, Reports & Tone Mastery', duration: '28 min' },
          { id: 'cft-2-2', title: 'Error-Free Grammar & Storytelling Structure', duration: '26 min' }
        ]
      },
      {
        moduleId: 'cft-m3',
        title: 'Phase 3: Executive Presence, Charisma & Capstone (Weeks 12–16)',
        lessons: [
          { id: 'cft-3-1', title: 'Body Language, Stage Confidence & Persuasion', duration: '32 min' },
          { id: 'cft-3-2', title: '1-on-1 Final Evaluation & Master Diploma', duration: '45 min' }
        ]
      }
    ]
  }
];

export async function runSeed() {
  await initDb();

  const defaultSocialLinks = [
    { platform: 'YouTube', url: 'https://youtube.com/@fluentpersonality', enabled: true },
    { platform: 'Instagram', url: 'https://instagram.com/fluentpersonality', enabled: true },
    { platform: 'WhatsApp', url: 'https://wa.me/919876543210', enabled: true },
    { platform: 'LinkedIn', url: 'https://linkedin.com/company/fluentpersonality', enabled: true },
    { platform: 'Facebook', url: 'https://facebook.com/fluentpersonality', enabled: true },
    { platform: 'Telegram', url: 'https://t.me/fluentpersonality', enabled: true }
  ];

  const defaultSettings = [
    ['brand_name', 'Fluent Personality'],
    ['tagline', 'Think Better, Speak Better, Become Better.'],
    ['logo_url', '/logo.jpg'],
    ['support_email', 'support@fluentpersonality.com'],
    ['trained_students_count', '18500'],
    ['announcement_active', 'true'],
    [
      'announcement_text',
      'New Live Spoken English & Public Speaking Batch starts this Monday! Use code FLUENT20 for 20% off or start with our FREE 7-Day Course.'
    ],
    ['announcement_cta_text', 'Explore Courses'],
    ['announcement_cta_link', '/courses'],
    ['popup_enabled', 'true'],
    [
      'popup_image',
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80'
    ],
    ['popup_title', 'New Spoken English & Public Speaking Cohort Open!'],
    ['popup_caption', 'Use code FLUENT20 for 20% off paid tracks or start with our FREE 7-Day Starter Course.'],
    ['popup_duration_seconds', '5'],
    ['popup_link', '/courses'],
    [
      'hero_highlights_json',
      JSON.stringify([
        { id: 'trained', value: '18,500+', label: 'Students Trained', type: 'metric', visible: true },
        { id: 'pricing', value: 'Free + Paid', label: 'Structured Courses', type: 'metric', visible: true },
        { id: 'years', value: '10+ Years', label: 'Mentor Leadership', type: 'metric', visible: true },
        { id: 'offer', value: 'Code FLUENT20 (20% Off)', label: 'Limited Cohort Offer', type: 'offer', visible: true }
      ])
    ],
    ['social_links_json', JSON.stringify(defaultSocialLinks)],
    ['payment_provider', 'razorpay'],
    ['payment_enabled', 'true'],
    ['payment_sandbox_mode', 'true'],
    ['payment_key_id', ''],
    ['payment_secret_key', ''],
    ['payment_webhook_secret', ''],
    ['certificate_signature_text', 'Girish Pandey'],
    ['certificate_signature_image', ''],
    ['certificate_signatory_title', 'Founder & Public Speaking Coach'],
    ['email_enabled', 'true'],
    ['smtp_host', ''],
    ['smtp_port', '587'],
    ['smtp_user', ''],
    ['smtp_pass', ''],
    ['smtp_from', 'Fluent Personality <no-reply@fluentpersonality.in>']
  ];

  for (const [key, value] of defaultSettings) {
    const exists = await queryOne('SELECT `key` FROM site_settings WHERE `key` = ?', [key]);
    if (!exists) {
      await runSql('INSERT INTO site_settings (`key`, `value`) VALUES (?, ?)', [key, value]);
    }
  }

  // Seed Courses only once (never resurrect deleted courses on restart)
  const coursesSeeded = await queryOne("SELECT `value` FROM site_settings WHERE `key` = 'courses_seeded'");
  const existingCourseCount = await queryOne('SELECT COUNT(*) as cnt FROM courses');
  if (!coursesSeeded && (!existingCourseCount || Number(existingCourseCount.cnt) === 0)) {
    for (const c of SEED_COURSES) {
      const defaultLink = `https://meet.fluentpersonality.in/room/${c.slug}`;
      const defaultLabel = c.is_free ? 'Open Free Starter Portal & Drills' : 'Join Live Cohort & Course Drive';
      const defaultLinks = JSON.stringify([{ label: defaultLabel, url: defaultLink }]);
      await runSql(
        `INSERT IGNORE INTO courses (
          slug, title, title_hi, category, level, duration, price_inr, original_price_inr,
          is_free, course_link, course_link_label, course_links_json, course_images_json, course_videos_json,
          badge, short_desc, short_desc_hi, highlights_json, syllabus_json, outcomes_json,
          comparison_json, is_featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, ?, ?, ?, ?, '{}', ?)`,
        [
          c.slug,
          c.title,
          c.title_hi,
          c.category,
          c.level,
          c.duration,
          c.price_inr,
          c.original_price_inr,
          c.is_free ? 1 : 0,
          defaultLink,
          defaultLabel,
          defaultLinks,
          c.badge,
          c.short_desc,
          c.short_desc_hi,
          JSON.stringify(c.highlights),
          JSON.stringify(c.syllabus),
          JSON.stringify(c.outcomes),
          c.is_featured
        ]
      );
    }
  }
  if (!coursesSeeded) {
    await runSql("INSERT INTO site_settings (`key`, `value`) VALUES ('courses_seeded', 'true') ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
  }

  // Seed 3 Mentors (1st pic sweta, 2nd ritu, 3rd girish)
  const existingMentors = await queryOne('SELECT id FROM mentors LIMIT 1');
  if (!existingMentors) {
    const mentors = [
      [
        'Girish Pandey',
        'Founder and Public Speaking Coach',
        10,
        'Public speaking mentor and communication strategist who has guided thousands of professionals, graduates, and leaders to speak with poise and authority.',
        'Girish Pandey',
        '/mentors/girish.jpg',
        1
      ],
      [
        'Ritu Singh',
        'Mentor and Guider',
        5,
        'Specializes in hesitation removal, conversational English fluency, and structured workplace communication for learners at every stage.',
        'Ritu Singh',
        '/mentors/ritu.jpg',
        2
      ],
      [
        'Sweta Gupta',
        'Mentor and Guider',
        5,
        'Passionate English writing and personality coach helping students master clarity, interview confidence, and daily speaking habits.',
        'Sweta Gupta',
        '/mentors/sweta.jpg',
        3
      ]
    ];
    for (const m of mentors) {
      await runSql(
        `INSERT INTO mentors (name, role, experience_years, bio, signature_text, photo_url, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        m
      );
    }
  }

  // Seed Student Videos
  const existingVideo = await queryOne('SELECT id FROM student_videos LIMIT 1');
  if (!existingVideo) {
    const videos = [
      [
        'Ananya Verma',
        'From Hesitation to Leading Client Calls in 8 Weeks',
        'Spoken English Mastery',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'Watch how daily 60-second speaking drills helped Ananya speak smoothly in her IT project reviews.'
      ],
      [
        'Rohan Kulkarni',
        'Cracked Campus Placement & GD Round with Confidence',
        'Interview Cracking & GD Pro',
        'https://www.youtube.com/watch?v=ysz5S6PUM-U',
        'Rohan shares his STAR framework preparation and stage-confidence transformation.'
      ]
    ];
    for (const v of videos) {
      await runSql(
        `INSERT INTO student_videos (student_name, title, course_name, video_url, caption)
         VALUES (?, ?, ?, ?, ?)`,
        v
      );
    }
  }

  // Seed Homepage Photo Gallery only once (never resurrect deleted photos on restart)
  const gallerySeeded = await queryOne("SELECT `value` FROM site_settings WHERE `key` = 'gallery_seeded'");
  const photoCountRow = await queryOne('SELECT COUNT(*) as cnt FROM gallery_photos');
  if (!gallerySeeded && (!photoCountRow || Number(photoCountRow.cnt) === 0)) {
    const photos = [
      [
        'Live Public Speaking Circle',
        'Students practicing impromptu 60-second speeches with mentor feedback.',
        'Speaking Lab',
        'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80'
      ],
      [
        'Personality & Stage Confidence Workshop',
        'Interactive body language, posture, and stage presence training session.',
        'Workshop',
        'https://images.unsplash.com/photo-1515169067868-5387ec356754?auto=format&fit=crop&w=900&q=80'
      ],
      [
        'Interview & Group Discussion Cohort',
        'Mock GD and HR interview practice with real-time scorecards.',
        'Career Prep',
        'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80'
      ],
      [
        'Executive Communication & Writing Bootcamp',
        'Collaborative writing clinics and business email mastery sessions.',
        'Writing Studio',
        'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=80'
      ]
    ];
    for (const p of photos) {
      await runSql(
        `INSERT INTO gallery_photos (title, caption, tag, image_url)
         VALUES (?, ?, ?, ?)`,
        p
      );
    }
  }
  if (!gallerySeeded) {
    await runSql("INSERT INTO site_settings (`key`, `value`) VALUES ('gallery_seeded', 'true') ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
  }

  // Seed Vocabulary Flip Cards
  const existingVocab = await queryOne('SELECT id FROM vocabulary LIMIT 1');
  if (!existingVocab) {
    const vocabList = [
      [
        'Articulate',
        'Adjective / Verb',
        '/ɑːrˈtɪk.jə.lət/',
        'Able to express thoughts and ideas clearly, fluently, and effectively.',
        'She gave an articulate presentation that convinced the entire board.'
      ],
      [
        'Concise',
        'Adjective',
        '/kənˈsaɪs/',
        'Giving a lot of information clearly and in a few words; brief but comprehensive.',
        'Keep your status emails concise so busy managers can read them in 20 seconds.'
      ],
      [
        'Poise',
        'Noun',
        '/pɔɪz/',
        'Graceful and elegant bearing; calm confidence under pressure.',
        'Even during tough Q&A, he answered every question with remarkable poise.'
      ],
      [
        'Empathy',
        'Noun',
        '/ˈem.pə.θi/',
        'The ability to understand and share the feelings and perspective of another person.',
        'Active listening builds empathy and instant trust in client conversations.'
      ],
      [
        'Persuasive',
        'Adjective',
        '/pərˈsweɪ.sɪv/',
        'Good at convincing someone to do or believe something through reasoning.',
        'Backing your opinion with a real example makes your argument far more persuasive.'
      ],
      [
        'Resilient',
        'Adjective',
        '/rɪˈzɪl.i.ənt/',
        'Able to recover quickly from difficulties or setbacks.',
        'Resilient speakers treat small mistakes as feedback rather than failure.'
      ]
    ];
    for (const v of vocabList) {
      await runSql(
        'INSERT INTO vocabulary (word, pos, phonetic, meaning, example) VALUES (?, ?, ?, ?, ?)',
        v
      );
    }
  }

  // Seed Blog Articles
  const existingBlog = await queryOne('SELECT id FROM blogs LIMIT 1');
  if (!existingBlog) {
    const blogPosts = [
      [
        'How to Stop Translating in Your Head & Speak English Naturally',
        'stop-translating-speak-english-naturally',
        'Spoken English',
        'Fluency, Mindset, Speaking',
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1000&q=80',
        'Girish Pandey',
        '5 min read',
        'Most learners know grammar rules yet freeze mid-sentence because they translate word-by-word. Learn the 3-step visual chunking method to speak smoothly.',
        `When you translate from your native language into English in real time, your brain has to do double the work: form a thought, translate vocabulary, reorder grammar, and then speak.\n\nInstead, try these three daily habits:\n\n1. Think in 3-Word Visual Chunks: Narrate what you see around you using short, complete phrases like "Making morning coffee" or "Reviewing today's agenda."\n2. Use Ready Sentence Starters: Begin responses with natural bridges such as "From my perspective...", "What worked well was...", or "Let me clarify that..."\n3. Replace Filler Words with a 1-Second Pause: Silence sounds confident; "um" and "actually" signal hesitation.\n\nPractice for 10 minutes daily in our Speaking Lab and watch your fluency transform within 3 weeks.`,
        1
      ],
      [
        'The BLUF Method: Write Crisp Corporate Emails People Actually Read',
        'bluf-method-crisp-corporate-emails',
        'English Writing',
        'Business Writing, Emails, Career',
        'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
        'Sweta Gupta',
        '4 min read',
        'Busy managers skim emails in 15 seconds. Discover how Bottom Line Up Front (BLUF) makes your writing clearer, shorter, and more persuasive.',
        `Most workplace emails bury the actual request in the fourth paragraph. The BLUF (Bottom Line Up Front) framework flips that structure.\n\nStart with the outcome or decision needed in your very first sentence:\n\n• Bad: "Hi team, I hope you are doing well. Last week we discussed the Q3 report and noticed..."\n• BLUF: "Hi team, Please review and approve the Q3 report by Thursday, 4 PM. Key highlights below."\n\nFollow with 2–3 bullet points of context and end with a clear next step. Your readers will thank you—and reply twice as fast.`,
        1
      ],
      [
        '5 Body Language Habits That Instantly Boost Stage & Interview Presence',
        'body-language-habits-stage-interview-presence',
        'Personality Development',
        'Body Language, Interviews, Confidence',
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1000&q=80',
        'Ritu Singh',
        '6 min read',
        'Before you say a single word, your posture, eye contact, and breathing set the room’s perception. Here are 5 practical adjustments for immediate poise.',
        `Communication is more than vocabulary—how you carry yourself determines how seriously people take your ideas.\n\n1. Open Shoulder Alignment: Avoid hunching over your laptop or podium.\n2. The 3-Second Eye Contact Rule: Hold steady, warm eye contact for one complete thought before shifting.\n3. Purposeful Hand Gestures: Keep hands visible above waist level to signal openness and clarity.\n4. Grounded Pacing: Speak 15% slower than your nervous instinct.\n5. Calm Closing Smile: Finish your sentence cleanly without trailing off.`,
        1
      ]
    ];
    for (const b of blogPosts) {
      await runSql(
        `INSERT INTO blogs (title, slug, category, tags, cover_image, author, read_time, excerpt, content, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        b
      );
    }
  }

  // Seed Coupons
  const coupons = [
    ['FLUENT20', 20, 3000, 1000, '20% off on all Fluent Personality paid courses & combos', 1, '2027-12-31'],
    ['WELCOME10', 10, 1500, 500, '10% welcome discount for new learners', 1, '2027-12-31'],
    ['CAREER25', 25, 2500, 4000, '25% off on orders above ₹4,000', 1, '2027-12-31']
  ];
  for (const cp of coupons) {
    const existing = await queryOne('SELECT id FROM coupons WHERE code = ?', [cp[0]]);
    if (!existing) {
      await runSql(
        `INSERT INTO coupons (code, discount_percent, max_discount_inr, min_order_inr, description, is_active, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        cp
      );
    }
  }

  // Seed Demo Student & Admin
  const demoStudent = await queryOne('SELECT id FROM users WHERE email = ?', ['student@fluentpersonality.in']);
  if (!demoStudent) {
    const studentHash = bcrypt.hashSync('Fluent@123', 10);
    const today = new Date().toISOString().slice(0, 10);
    const { lastInsertRowid: studentId } = await runSql(
      `INSERT INTO users (name, email, password_hash, phone, role, streak_days, streak_freezes, last_active_date)
       VALUES (?, ?, ?, ?, 'student', 5, 2, ?)`,
      ['Aarav Sharma', 'student@fluentpersonality.in', studentHash, '+91 98765 43210', today]
    );

    const firstCourse = await queryOne('SELECT id, price_inr FROM courses WHERE slug = ?', ['spoken-english-mastery']);
    if (firstCourse && studentId) {
      const { lastInsertRowid: orderId } = await runSql(
        `INSERT INTO orders (user_id, order_number, items_json, subtotal_inr, discount_inr, coupon_code, total_inr, payment_method, payment_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'demo_instant', 'paid')`,
        [
          studentId,
          'FP-2026-1001',
          JSON.stringify([{ courseId: firstCourse.id, title: 'Spoken English Mastery: Speak Without Hesitation', price_inr: firstCourse.price_inr, qty: 1 }]),
          firstCourse.price_inr,
          0,
          '',
          firstCourse.price_inr
        ]
      );
      await runSql('INSERT INTO enrollments (user_id, course_id, order_id) VALUES (?, ?, ?)', [
        studentId,
        firstCourse.id,
        orderId
      ]);
      await runSql('INSERT INTO lesson_progress (user_id, course_id, lesson_id, completed) VALUES (?, ?, ?, 1)', [
        studentId,
        firstCourse.id,
        'sem-1-1'
      ]);
      await runSql(
        `INSERT INTO practice_logs (user_id, type, prompt, content, metrics_json)
         VALUES (?, 'speaking', ?, ?, ?)`,
        [
          studentId,
          'Describe a recent challenge you solved at work or college.',
          'Audio recorded (48s) — Practiced pausing instead of using filler words.',
          JSON.stringify({ durationSec: 48, estimatedWpm: 126, fillerCount: 2 })
        ]
      );
      const tasks = [
        ['hw-1', 'Record a 60-second self-introduction without using "uh" or "actually"', 1],
        ['hw-2', 'Write 1 BLUF-style status update email in the Writing Studio', 0],
        ['hw-3', 'Master 5 new executive vocabulary cards', 0]
      ];
      for (const [key, title, done] of tasks) {
        await runSql('INSERT INTO homework_tasks (user_id, course_id, task_key, title, completed) VALUES (?, ?, ?, ?, ?)', [
          studentId,
          firstCourse.id,
          key,
          title,
          done
        ]);
      }
    }
  }

  const adminHash = bcrypt.hashSync('Girish@2026', 10);
  const newAdmin = await queryOne('SELECT id FROM users WHERE email = ?', ['admin@fluentpersonality.com']);
  const legacyAdmin = await queryOne('SELECT id FROM users WHERE email = ?', ['admin@fluentpersonality.in']);
  if (!newAdmin && legacyAdmin) {
    await runSql(
      'UPDATE users SET email = ?, password_hash = ? WHERE id = ?',
      ['admin@fluentpersonality.com', adminHash, legacyAdmin.id]
    );
  } else if (!newAdmin) {
    await runSql(
      `INSERT INTO users (name, email, password_hash, phone, role, streak_days, streak_freezes)
       VALUES (?, ?, ?, ?, 'admin', 1, 2)`,
      ['Fluent Admin', 'admin@fluentpersonality.com', adminHash, '+91 90000 00000']
    );
  }

  // Seed Course Categories (only once)
  const catsSeeded = await queryOne("SELECT `value` FROM site_settings WHERE `key` = 'categories_seeded'");
  const existingCat = await queryOne('SELECT id FROM course_categories LIMIT 1');
  if (!catsSeeded && !existingCat) {
    const cats = [
      ['Spoken English', 1],
      ['English Writing', 2],
      ['Communication & Personality', 3],
      ['Value Combos', 4]
    ];
    for (const [name, order] of cats) {
      await runSql('INSERT IGNORE INTO course_categories (name, display_order) VALUES (?, ?)', [name, order]);
    }
  }
  if (!catsSeeded) {
    await runSql("INSERT INTO site_settings (`key`, `value`) VALUES ('categories_seeded', 'true') ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
  }

  // Seed 60-Second Fluency Daily Topics (only once)
  const topicsSeeded = await queryOne("SELECT `value` FROM site_settings WHERE `key` = 'topics_seeded'");
  const existingTopic = await queryOne('SELECT id FROM speaking_topics LIMIT 1');
  if (!topicsSeeded && !existingTopic) {
    const topics = [
      ['Introduce yourself in 60 seconds as if you are meeting a senior client for the first time.', 'Introduction'],
      ['Describe a difficult challenge you overcame at work or college and what you learned.', 'Storytelling'],
      ['Explain your favorite book, movie, or habit and why everyone should try it.', 'Opinion'],
      ['Pitch a new idea to your manager using the PREP (Point, Reason, Example, Point) structure.', 'Workplace'],
      ['Talk about how technology has changed the way we communicate in daily life.', 'General']
    ];
    for (const [topic, category] of topics) {
      await runSql('INSERT INTO speaking_topics (topic, category) VALUES (?, ?)', [topic, category]);
    }
  }
  if (!topicsSeeded) {
    await runSql("INSERT INTO site_settings (`key`, `value`) VALUES ('topics_seeded', 'true') ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
  }

  // Seed 2-Minute Fluency Diagnostic Quiz Questions (only once)
  const quizSeeded = await queryOne("SELECT `value` FROM site_settings WHERE `key` = 'quiz_seeded'");
  const existingQuiz = await queryOne('SELECT id FROM quiz_questions LIMIT 1');
  if (!quizSeeded && !existingQuiz) {
    const questions = [
      {
        question: 'When asked an unexpected question in English during a meeting or interview, what happens?',
        is_goal: 0,
        display_order: 1,
        options: [
          { label: 'I freeze or translate word-by-word from my native language', score: 1 },
          { label: 'I know the answer but hesitate and use many filler words', score: 2 },
          { label: 'I can answer, though my sentences feel slightly unstructured', score: 3 },
          { label: 'I respond smoothly and concisely under pressure', score: 4 }
        ]
      },
      {
        question: 'How confident are you writing professional emails, Slack updates, or proposals?',
        is_goal: 0,
        display_order: 2,
        options: [
          { label: 'I frequently worry about grammar, tenses, and tone', score: 1 },
          { label: 'I rely heavily on rewriting tools and take too long', score: 2 },
          { label: 'I write decently but want executive polish & brevity', score: 3 },
          { label: 'I write crisp, persuasive emails effortlessly', score: 4 }
        ]
      },
      {
        question: 'How would you rate your body language, eye contact, and stage/camera presence?',
        is_goal: 0,
        display_order: 3,
        options: [
          { label: 'I feel nervous and avoid speaking up in groups', score: 1 },
          { label: 'I participate occasionally but lack vocal authority', score: 2 },
          { label: 'Comfortable 1-on-1, but want stronger stage & GD presence', score: 3 },
          { label: 'Confident in front of audiences and senior leaders', score: 4 }
        ]
      },
      {
        question: 'What is your #1 communication goal over the next 60 days?',
        is_goal: 1,
        display_order: 4,
        options: [
          { label: 'Speak English fluently without hesitation', score: 2, goal: 'speaking' },
          { label: 'Master professional writing & grammar precision', score: 2, goal: 'writing' },
          { label: 'Build charisma, interview skills & public speaking', score: 3, goal: 'personality' },
          { label: 'Complete 360° transformation (Speaking + Writing + Personality)', score: 3, goal: 'all' }
        ]
      }
    ];
    for (const q of questions) {
      await runSql(
        'INSERT INTO quiz_questions (question, options_json, is_goal, display_order) VALUES (?, ?, ?, ?)',
        [q.question, JSON.stringify(q.options), q.is_goal, q.display_order]
      );
    }
  }
  if (!quizSeeded) {
    await runSql("INSERT INTO site_settings (`key`, `value`) VALUES ('quiz_seeded', 'true') ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
  }

  // Seed GhostChat Ad Banner (only once)
  const adsSeeded = await queryOne("SELECT `value` FROM site_settings WHERE `key` = 'ghostchat_ads_seeded'");
  const existingAd = await queryOne('SELECT id FROM ghostchat_ads LIMIT 1');
  if (!adsSeeded && !existingAd) {
    await runSql(
      `INSERT INTO ghostchat_ads (title, subtitle, cta_text, cta_link, badge_text, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        'Master Spoken English & Public Speaking in 8 Weeks!',
        'Join our live mentor-led cohort. Use code FLUENT20 for 20% off or start our FREE 7-Day Starter.',
        'Explore Courses',
        '/courses',
        'Featured Cohort'
      ]
    );
  }
  if (!adsSeeded) {
    await runSql("INSERT INTO site_settings (`key`, `value`) VALUES ('ghostchat_ads_seeded', 'true') ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
  }

  // Seed default About, Privacy Policy, and Cookie Policy pages (INSERT IGNORE preserves admin edits)
  const defaultPages = [
    [
      'about',
      'About Fluent Personality',
      'Think Better, Speak Better, Become Better.',
      `## Our Mission\nFluent Personality is an EdTech and communication coaching academy dedicated to helping students, job seekers, and working professionals overcome hesitation, master spoken & written English, and project confident leadership presence.\n\n## Core Learning Pillars\n• **Spoken English Fluency:** Break word-by-word translation habits and build spontaneous speaking confidence with 60-second daily drills.\n• **Professional English Writing:** Write clear, persuasive emails, proposals, and reports using proven corporate frameworks like BLUF.\n• **Personality & Public Speaking:** Master body language, vocal authority, interview storytelling, and stage poise under expert guidance.\n\n## Mentorship\nLearn directly with our mentors Girish Pandey, Ritu Singh, and Sweta Gupta across Free Starter and structured Paid cohorts.`
    ],
    [
      'privacy-policy',
      'Privacy Policy',
      'How Fluent Personality protects your account, learning logs, and payment information.',
      `## 1. Information We Collect\nWe collect only the information needed to deliver your courses and support: your name, email address, phone number (when registering or submitting an inquiry), course enrollment records, and optional Practice Lab logs.\n\n## 2. Payments & Security\nPaid course transactions are processed securely through configured payment gateways (such as Razorpay or Stripe). We never store raw credit/debit card numbers or CVV details on our servers.\n\n## 3. Microphone & Practice Lab Recordings\nBrowser microphone access in the Practice Lab or GhostChat voice notes is activated only when you explicitly click record and is used solely for your session.\n\n## 4. Automated Enrollment Emails & Inquiries\nWhen you enroll in a course, we send an automated order confirmation and course access email. Contact form inquiries are used strictly by our admissions counselors to assist you.`
    ],
    [
      'cookie-policy',
      'Cookie Policy',
      'Details on essential cookies and local browser storage used on Fluent Personality.',
      `## 1. What Are Cookies & Local Storage?\nCookies and browser local storage are small pieces of data stored on your device to keep you signed in, remember your preferences, and deliver a smooth learning experience.\n\n## 2. Essential Storage We Use\n• **Authentication Session (fp_token):** Keeps you securely logged in to My Learning Portal and Admin Studio.\n• **Learning Cart (fp_cart):** Preserves courses you added to your cart before checkout.\n• **GhostChat Guest ID (fp_ghostchat_guest_id):** Keeps your chosen Guest ID active in GhostChat across refreshes until you leave.\n\n## 3. Functional & Preference Storage\n• **Theme Preference (fp_theme):** Remembers your Light Mode or Dark Mode choice.\n\n## 4. Managing Your Preferences\nYou can clear or disable cookies and site storage anytime from your browser settings. Note that clearing essential storage will sign you out of your learning session.`
    ]
  ];
  for (const [slug, title, subtitle, content] of defaultPages) {
    await runSql(
      'INSERT IGNORE INTO site_pages (slug, title, subtitle, content, updated_by) VALUES (?, ?, ?, ?, ?)',
      [slug, title, subtitle, content, 'System']
    );
  }

  await saveDb();
  console.log('Database seeded successfully.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
