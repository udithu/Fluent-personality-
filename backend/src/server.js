import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb, queryAll } from './db.js';
import { runSeed } from './seed.js';
import authRoutes from './routes/auth.js';
import courseRoutes from './routes/courses.js';
import couponRoutes from './routes/coupons.js';
import orderRoutes from './routes/orders.js';
import progressRoutes from './routes/progress.js';
import practiceRoutes from './routes/practice.js';
import quizRoutes from './routes/quiz.js';
import settingsRoutes from './routes/settings.js';
import mentorRoutes from './routes/mentors.js';
import { videosRouter, galleryRouter } from './routes/showcase.js';
import inquiryRoutes from './routes/inquiries.js';
import vocabularyRoutes from './routes/vocabulary.js';
import blogRoutes from './routes/blogs.js';
import { paymentAdminRouter, paymentRouter } from './routes/payments.js';
import emailSettingsRoutes from './routes/emailSettings.js';
import topicsRoutes from './routes/topics.js';
import categoriesRoutes from './routes/categories.js';
import materialsRoutes from './routes/materials.js';
import binRoutes from './routes/bin.js';
import ghostchatRoutes from './routes/ghostchat.js';
import pagesRoutes from './routes/pages.js';
import challengesRoutes from './routes/challenges.js';
import fillerWordsRoutes from './routes/fillerWords.js';
import complaintsRoutes from './routes/complaints.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'] : '*',
    credentials: true
  })
);
app.use(express.json({ limit: '25mb' }));

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Fluent Personality API',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/admin/courses', courseRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin/orders', orderRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/practice', practiceRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin/settings', settingsRoutes);
app.use('/api/mentors', mentorRoutes);
app.use('/api/admin/mentors', mentorRoutes);
app.use('/api/student-videos', videosRouter);
app.use('/api/admin/student-videos', videosRouter);
app.use('/api/gallery', galleryRouter);
app.use('/api/admin/gallery', galleryRouter);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/admin/inquiries', inquiryRoutes);
app.use('/api/vocabulary', vocabularyRoutes);
app.use('/api/admin/vocabulary', vocabularyRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/admin/blogs', blogRoutes);
app.use('/api/payments', paymentRouter);
app.use('/api/admin/payment-settings', paymentAdminRouter);
app.use('/api/admin/email-settings', emailSettingsRoutes);
app.use('/api/topics', topicsRoutes);
app.use('/api/admin/topics', topicsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/admin/categories', categoriesRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/admin/materials', materialsRoutes);
app.use('/api/admin/bin', binRoutes);
app.use('/api/ghostchat', ghostchatRoutes);
app.use('/api/admin/ghostchat', ghostchatRoutes);
app.use('/api/pages', pagesRoutes);
app.use('/api/admin/pages', pagesRoutes);
app.use('/api/challenges', challengesRoutes);
app.use('/api/admin/challenges', challengesRoutes);
app.use('/api/filler-words', fillerWordsRoutes);
app.use('/api/admin/filler-words', fillerWordsRoutes);
app.use('/api/complaints', complaintsRoutes);
app.use('/api/admin/complaints', complaintsRoutes);

app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Dynamic SEO routes: /robots.txt and /sitemap.xml
app.get('/robots.txt', (req, res) => {
  const siteUrl = (process.env.CLIENT_URL || 'https://fluentpersonality.com').replace(/\/+$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-learning\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const siteUrl = (process.env.CLIENT_URL || 'https://fluentpersonality.com').replace(/\/+$/, '');
    const today = new Date().toISOString().slice(0, 10);
    const staticRoutes = [
      { path: '/', changefreq: 'weekly', priority: '1.0' },
      { path: '/courses', changefreq: 'weekly', priority: '0.9' },
      { path: '/practice', changefreq: 'weekly', priority: '0.8' },
      { path: '/quiz', changefreq: 'monthly', priority: '0.8' },
      { path: '/mentors', changefreq: 'monthly', priority: '0.7' },
      { path: '/showcase', changefreq: 'weekly', priority: '0.7' },
      { path: '/blog', changefreq: 'weekly', priority: '0.8' },
      { path: '/speaking-material', changefreq: 'weekly', priority: '0.8' },
      { path: '/chat', changefreq: 'daily', priority: '0.7' },
      { path: '/challenges-leaderboard', changefreq: 'daily', priority: '0.7' },
      { path: '/complaint', changefreq: 'monthly', priority: '0.6' },
      { path: '/about', changefreq: 'monthly', priority: '0.6' },
      { path: '/contact', changefreq: 'monthly', priority: '0.7' },
      { path: '/privacy-policy', changefreq: 'yearly', priority: '0.4' },
      { path: '/cookie-policy', changefreq: 'yearly', priority: '0.4' }
    ];
    let blogUrls = [];
    try {
      const blogs = await queryAll('SELECT slug, created_at FROM blogs WHERE is_published = 1 ORDER BY id DESC LIMIT 100');
      blogUrls = blogs
        .filter((b) => b.slug)
        .map((b) => ({
          path: `/blog/${b.slug}`,
          lastmod: b.created_at ? new Date(b.created_at).toISOString().slice(0, 10) : today,
          changefreq: 'monthly',
          priority: '0.7'
        }));
    } catch {
      blogUrls = [];
    }
    const allUrls = [...staticRoutes.map((r) => ({ ...r, lastmod: today })), ...blogUrls];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
      .map(
        (u) =>
          `  <url>\n    <loc>${siteUrl}${u.path}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch (err) {
    console.error('Dynamic sitemap error:', err);
    res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
});

// Serve built React frontend in production (supports both Hostinger Root=backend and full monorepo)
const candidateFrontendDirs = [
  path.resolve(__dirname, '../public'),
  path.resolve(__dirname, '../../frontend/dist')
];
const frontendDistDir = candidateFrontendDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html')));

if (frontendDistDir) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Fluent Personality API',
      message: 'Backend API is running. Use /api/health to verify status.'
    });
  });
}

app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  await initDb();
  await runSeed();
  app.listen(PORT, () => {
    console.log(`Fluent Personality API running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
