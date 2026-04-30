// src/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const { refreshAllPodcasts } = require('./services/rssService');

const app = express();
const PORT = process.env.PORT || 3001;
const FEED_REFRESH_INTERVAL = parseInt(process.env.FEED_REFRESH_INTERVAL) || 15;

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many authentication attempts, try again later' },
});

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/podcasts', require('./routes/podcasts'));
app.use('/api/episodes', require('./routes/episodes'));
app.use('/api/playlists', require('./routes/playlists'));
app.use('/api/search', require('./routes/search'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// RSS refresh cron job — every N minutes
const cronExpression = `*/${FEED_REFRESH_INTERVAL} * * * *`;
cron.schedule(cronExpression, async () => {
  console.log(`[Cron] Running RSS refresh (every ${FEED_REFRESH_INTERVAL} min)`);
  try {
    await refreshAllPodcasts();
  } catch (err) {
    console.error('[Cron] RSS refresh failed:', err);
  }
});

app.listen(PORT, () => {
  console.log(`🎙️  Linecaster API running on port ${PORT}`);
  console.log(`📡 RSS feeds refresh every ${FEED_REFRESH_INTERVAL} minutes`);
});

module.exports = app;
