// src/routes/podcasts.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { fetchAndStorePodcast } = require('../services/rssService');

const router = express.Router();

// GET /api/podcasts — user's subscribed podcasts
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, up.subscribed_at
       FROM podcasts p
       JOIN user_podcasts up ON up.podcast_id = p.id
       WHERE up.user_id = $1
       ORDER BY up.subscribed_at DESC`,
      [req.user.id]
    );
    res.json({ podcasts: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch podcasts' });
  }
});

// POST /api/podcasts — add podcast via RSS URL
router.post(
  '/',
  authenticate,
  [body('rssUrl').isURL({ protocols: ['http', 'https'] })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Invalid RSS URL' });
    }

    const { rssUrl } = req.body;

    try {
      const { podcast } = await fetchAndStorePodcast(rssUrl);

      // Subscribe user if not already
      await pool.query(
        `INSERT INTO user_podcasts (user_id, podcast_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [req.user.id, podcast.id]
      );

      res.status(201).json({ podcast });
    } catch (err) {
      console.error(err);
      res.status(400).json({ error: err.message || 'Failed to add podcast' });
    }
  }
);

// GET /api/podcasts/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const podcastResult = await pool.query(
      `SELECT p.*, 
        EXISTS(SELECT 1 FROM user_podcasts WHERE user_id = $2 AND podcast_id = p.id) AS subscribed
       FROM podcasts p WHERE p.id = $1`,
      [req.params.id, req.user.id]
    );

    if (!podcastResult.rows[0]) {
      return res.status(404).json({ error: 'Podcast not found' });
    }

    const episodesResult = await pool.query(
      `SELECT e.*,
        pp.position AS playback_position,
        pp.completed AS playback_completed,
        EXISTS(SELECT 1 FROM saved_episodes WHERE user_id = $2 AND episode_id = e.id) AS is_saved
       FROM episodes e
       LEFT JOIN playback_progress pp ON pp.episode_id = e.id AND pp.user_id = $2
       WHERE e.podcast_id = $1
       ORDER BY e.published_at DESC NULLS LAST
       LIMIT 100`,
      [req.params.id, req.user.id]
    );

    res.json({
      podcast: podcastResult.rows[0],
      episodes: episodesResult.rows,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch podcast' });
  }
});

// DELETE /api/podcasts/:id — unsubscribe
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM user_podcasts WHERE user_id = $1 AND podcast_id = $2',
      [req.user.id, req.params.id]
    );
    res.json({ message: 'Unsubscribed successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

// POST /api/podcasts/:id/refresh — manually refresh a specific podcast
router.post('/:id/refresh', authenticate, async (req, res) => {
  try {
    const result = await pool.query('SELECT rss_url FROM podcasts WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Podcast not found' });

    const { podcast } = await fetchAndStorePodcast(result.rows[0].rss_url);
    res.json({ podcast });
  } catch (err) {
    res.status(500).json({ error: 'Refresh failed' });
  }
});

module.exports = router;
