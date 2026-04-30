// src/routes/search.js
const express = require('express');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/search?q=...
router.get('/', authenticate, async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q || q.length < 2) return res.json({ podcasts: [], episodes: [] });

  const search = `%${q}%`;

  try {
    const [podcastsResult, episodesResult] = await Promise.all([
      pool.query(
        `SELECT p.*,
          EXISTS(SELECT 1 FROM user_podcasts WHERE user_id = $2 AND podcast_id = p.id) AS subscribed
         FROM podcasts p
         WHERE p.title ILIKE $1 OR p.author ILIKE $1 OR p.description ILIKE $1
         ORDER BY p.episode_count DESC
         LIMIT 10`,
        [search, req.user.id]
      ),
      pool.query(
        `SELECT e.*,
          p.title AS podcast_title,
          p.image_url AS podcast_image_url
         FROM episodes e
         JOIN podcasts p ON p.id = e.podcast_id
         JOIN user_podcasts up ON up.podcast_id = p.id AND up.user_id = $2
         WHERE e.title ILIKE $1
         ORDER BY e.published_at DESC NULLS LAST
         LIMIT 15`,
        [search, req.user.id]
      ),
    ]);

    res.json({
      podcasts: podcastsResult.rows,
      episodes: episodesResult.rows,
    });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

module.exports = router;
