// src/routes/playlists.js
const express = require('express');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/playlists
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT pl.*,
        COUNT(pe.id) AS episode_count,
        (SELECT e.image_url FROM playlist_episodes pe2
         JOIN episodes e ON e.id = pe2.episode_id
         WHERE pe2.playlist_id = pl.id
         ORDER BY pe2.position ASC LIMIT 1) AS cover_image_url
       FROM playlists pl
       LEFT JOIN playlist_episodes pe ON pe.playlist_id = pl.id
       WHERE pl.user_id = $1
       GROUP BY pl.id
       ORDER BY pl.updated_at DESC`,
      [req.user.id]
    );
    res.json({ playlists: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

// POST /api/playlists
router.post('/', authenticate, async (req, res) => {
  const { name, description, is_public } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });

  try {
    const result = await pool.query(
      `INSERT INTO playlists (user_id, name, description, is_public)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, name.trim(), description || null, is_public || false]
    );
    res.status(201).json({ playlist: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create playlist' });
  }
});

// GET /api/playlists/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const playlistResult = await pool.query(
      'SELECT * FROM playlists WHERE id = $1 AND (user_id = $2 OR is_public = TRUE)',
      [req.params.id, req.user.id]
    );
    if (!playlistResult.rows[0]) return res.status(404).json({ error: 'Playlist not found' });

    const episodesResult = await pool.query(
      `SELECT e.*,
        p.title AS podcast_title,
        p.image_url AS podcast_image_url,
        pe.position,
        pe.added_at,
        pp.position AS playback_position,
        pp.completed AS playback_completed,
        EXISTS(SELECT 1 FROM saved_episodes WHERE user_id = $2 AND episode_id = e.id) AS is_saved
       FROM playlist_episodes pe
       JOIN episodes e ON e.id = pe.episode_id
       JOIN podcasts p ON p.id = e.podcast_id
       LEFT JOIN playback_progress pp ON pp.episode_id = e.id AND pp.user_id = $2
       WHERE pe.playlist_id = $1
       ORDER BY pe.position ASC`,
      [req.params.id, req.user.id]
    );

    res.json({ playlist: playlistResult.rows[0], episodes: episodesResult.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch playlist' });
  }
});

// PATCH /api/playlists/:id
router.patch('/:id', authenticate, async (req, res) => {
  const { name, description, is_public } = req.body;
  try {
    const result = await pool.query(
      `UPDATE playlists SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        is_public = COALESCE($3, is_public),
        updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [name || null, description || null, is_public ?? null, req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Playlist not found' });
    res.json({ playlist: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update playlist' });
  }
});

// DELETE /api/playlists/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.query('DELETE FROM playlists WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ message: 'Playlist deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete playlist' });
  }
});

// POST /api/playlists/:id/episodes — add episode to playlist
router.post('/:id/episodes', authenticate, async (req, res) => {
  const { episodeId } = req.body;
  if (!episodeId) return res.status(400).json({ error: 'episodeId required' });

  try {
    // Verify playlist belongs to user
    const playlistResult = await pool.query(
      'SELECT id FROM playlists WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!playlistResult.rows[0]) return res.status(404).json({ error: 'Playlist not found' });

    // Get next position
    const posResult = await pool.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM playlist_episodes WHERE playlist_id = $1',
      [req.params.id]
    );
    const position = posResult.rows[0].next_pos;

    await pool.query(
      `INSERT INTO playlist_episodes (playlist_id, episode_id, position) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [req.params.id, episodeId, position]
    );

    await pool.query('UPDATE playlists SET updated_at = NOW() WHERE id = $1', [req.params.id]);

    res.status(201).json({ message: 'Episode added' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add episode' });
  }
});

// DELETE /api/playlists/:id/episodes/:episodeId
router.delete('/:id/episodes/:episodeId', authenticate, async (req, res) => {
  try {
    const playlistResult = await pool.query(
      'SELECT id FROM playlists WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!playlistResult.rows[0]) return res.status(404).json({ error: 'Playlist not found' });

    await pool.query(
      'DELETE FROM playlist_episodes WHERE playlist_id = $1 AND episode_id = $2',
      [req.params.id, req.params.episodeId]
    );
    res.json({ message: 'Episode removed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove episode' });
  }
});

module.exports = router;
