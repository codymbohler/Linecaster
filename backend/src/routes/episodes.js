// src/routes/episodes.js
const express = require('express');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/episodes/feed — user's episode feed from all subscribed podcasts
router.get('/feed', authenticate, async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 30;
  const offset = (page - 1) * limit;

  try {
    const result = await pool.query(
      `SELECT e.*,
        p.title AS podcast_title,
        p.image_url AS podcast_image_url,
        p.author AS podcast_author,
        pp.position AS playback_position,
        pp.completed AS playback_completed,
        EXISTS(SELECT 1 FROM saved_episodes WHERE user_id = $1 AND episode_id = e.id) AS is_saved
       FROM episodes e
       JOIN podcasts p ON p.id = e.podcast_id
       JOIN user_podcasts up ON up.podcast_id = p.id AND up.user_id = $1
       LEFT JOIN playback_progress pp ON pp.episode_id = e.id AND pp.user_id = $1
       ORDER BY e.published_at DESC NULLS LAST
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    const totalResult = await pool.query(
      `SELECT COUNT(*) FROM episodes e
       JOIN user_podcasts up ON up.podcast_id = e.podcast_id AND up.user_id = $1`,
      [req.user.id]
    );

    res.json({
      episodes: result.rows,
      total: parseInt(totalResult.rows[0].count),
      page,
      limit,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});

// GET /api/episodes/saved — user's saved episodes
router.get('/saved', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*,
        p.title AS podcast_title,
        p.image_url AS podcast_image_url,
        p.author AS podcast_author,
        pp.position AS playback_position,
        pp.completed AS playback_completed,
        se.saved_at
       FROM saved_episodes se
       JOIN episodes e ON e.id = se.episode_id
       JOIN podcasts p ON p.id = e.podcast_id
       LEFT JOIN playback_progress pp ON pp.episode_id = e.id AND pp.user_id = $1
       WHERE se.user_id = $1
       ORDER BY se.saved_at DESC`,
      [req.user.id]
    );
    res.json({ episodes: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch saved episodes' });
  }
});

// GET /api/episodes/in-progress — episodes the user has started
router.get('/in-progress', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*,
        p.title AS podcast_title,
        p.image_url AS podcast_image_url,
        p.author AS podcast_author,
        pp.position AS playback_position,
        pp.completed AS playback_completed
       FROM playback_progress pp
       JOIN episodes e ON e.id = pp.episode_id
       JOIN podcasts p ON p.id = e.podcast_id
       WHERE pp.user_id = $1 AND pp.completed = FALSE AND pp.position > 0
       ORDER BY pp.updated_at DESC
       LIMIT 20`,
      [req.user.id]
    );
    res.json({ episodes: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch in-progress episodes' });
  }
});

// GET /api/episodes/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*,
        p.title AS podcast_title,
        p.image_url AS podcast_image_url,
        p.author AS podcast_author,
        pp.position AS playback_position,
        pp.completed AS playback_completed,
        EXISTS(SELECT 1 FROM saved_episodes WHERE user_id = $2 AND episode_id = e.id) AS is_saved
       FROM episodes e
       JOIN podcasts p ON p.id = e.podcast_id
       LEFT JOIN playback_progress pp ON pp.episode_id = e.id AND pp.user_id = $2
       WHERE e.id = $1`,
      [req.params.id, req.user.id]
    );

    if (!result.rows[0]) return res.status(404).json({ error: 'Episode not found' });
    res.json({ episode: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch episode' });
  }
});

// POST /api/episodes/:id/save — save/unsave episode
router.post('/:id/save', authenticate, async (req, res) => {
  try {
    const existing = await pool.query(
      'SELECT id FROM saved_episodes WHERE user_id = $1 AND episode_id = $2',
      [req.user.id, req.params.id]
    );

    if (existing.rows.length > 0) {
      await pool.query(
        'DELETE FROM saved_episodes WHERE user_id = $1 AND episode_id = $2',
        [req.user.id, req.params.id]
      );
      res.json({ saved: false });
    } else {
      await pool.query(
        'INSERT INTO saved_episodes (user_id, episode_id) VALUES ($1, $2)',
        [req.user.id, req.params.id]
      );
      res.json({ saved: true });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to save episode' });
  }
});

// PUT /api/episodes/:id/progress — update playback position
router.put('/:id/progress', authenticate, async (req, res) => {
  const { position, duration, completed } = req.body;

  try {
    await pool.query(
      `INSERT INTO playback_progress (user_id, episode_id, position, duration, completed, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (user_id, episode_id) DO UPDATE SET
         position = EXCLUDED.position,
         duration = COALESCE(EXCLUDED.duration, playback_progress.duration),
         completed = EXCLUDED.completed,
         updated_at = NOW()`,
      [req.user.id, req.params.id, position || 0, duration || null, completed || false]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save progress' });
  }
});

module.exports = router;
