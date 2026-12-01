import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db.js';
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

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'] : '*',
    credentials: true
  })
);
app.use(express.json({ limit: '10mb' }));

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

app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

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
