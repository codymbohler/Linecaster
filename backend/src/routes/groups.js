// src/routes/groups.js
const express = require('express');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/groups — list user's groups
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT g.*,
        COUNT(DISTINCT gp.podcast_id) AS podcast_count
       FROM groups g
       LEFT JOIN group_podcasts gp ON gp.group_id = g.id
       WHERE g.user_id = $1
       GROUP BY g.id
       ORDER BY g.created_at DESC`,
      [req.user.id]
    );
    res.json({ groups: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// POST /api/groups — create group
router.post('/', authenticate, async (req, res) => {
  const { name, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
  try {
    const result = await pool.query(
      `INSERT INTO groups (user_id, name, description)
       VALUES ($1, $2, $3) RETURNING *`,
      [req.user.id, name.trim(), description || null]
    );
    res.status(201).json({ group: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// GET /api/groups/:id — get group with podcasts
router.get('/:id', authenticate, async (req, res) => {
  try {
    const groupResult = await pool.query(
      'SELECT * FROM groups WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!groupResult.rows[0]) return res.status(404).json({ error: 'Group not found' });

    const podcastsResult = await pool.query(
      `SELECT p.*, gp.added_at
       FROM group_podcasts gp
       JOIN podcasts p ON p.id = gp.podcast_id
       WHERE gp.group_id = $1
       ORDER BY p.title ASC`,
      [req.params.id]
    );

    res.json({ group: groupResult.rows[0], podcasts: podcastsResult.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// PATCH /api/groups/:id — update group
router.patch('/:id', authenticate, async (req, res) => {
  const { name, description } = req.body;
  try {
    const result = await pool.query(
      `UPDATE groups SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        updated_at = NOW()
       WHERE id = $3 AND user_id = $4 RETURNING *`,
      [name || null, description ?? null, req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Group not found' });
    res.json({ group: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update group' });
  }
});

// DELETE /api/groups/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM groups WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Group deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete group' });
  }
});

// POST /api/groups/:id/podcasts — add podcast to group
router.post('/:id/podcasts', authenticate, async (req, res) => {
  const { podcastId } = req.body;
  if (!podcastId) return res.status(400).json({ error: 'podcastId required' });
  try {
    const groupResult = await pool.query(
      'SELECT id FROM groups WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!groupResult.rows[0]) return res.status(404).json({ error: 'Group not found' });

    await pool.query(
      `INSERT INTO group_podcasts (group_id, podcast_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [req.params.id, podcastId]
    );
    res.status(201).json({ message: 'Podcast added to group' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add podcast to group' });
  }
});

// DELETE /api/groups/:id/podcasts/:podcastId
router.delete('/:id/podcasts/:podcastId', authenticate, async (req, res) => {
  try {
    const groupResult = await pool.query(
      'SELECT id FROM groups WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!groupResult.rows[0]) return res.status(404).json({ error: 'Group not found' });

    await pool.query(
      'DELETE FROM group_podcasts WHERE group_id = $1 AND podcast_id = $2',
      [req.params.id, req.params.podcastId]
    );
    res.json({ message: 'Podcast removed from group' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove podcast from group' });
  }
});

// GET /api/groups/:id/feed — episodes from podcasts in this group
router.get('/:id/feed', authenticate, async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 30;
  const offset = (page - 1) * limit;

  try {
    const groupResult = await pool.query(
      'SELECT * FROM groups WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!groupResult.rows[0]) return res.status(404).json({ error: 'Group not found' });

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
       JOIN group_podcasts gp ON gp.podcast_id = p.id AND gp.group_id = $1
       LEFT JOIN playback_progress pp ON pp.episode_id = e.id AND pp.user_id = $2
       ORDER BY e.published_at DESC NULLS LAST
       LIMIT $3 OFFSET $4`,
      [req.params.id, req.user.id, limit, offset]
    );

    const totalResult = await pool.query(
      `SELECT COUNT(*) FROM episodes e
       JOIN group_podcasts gp ON gp.podcast_id = e.podcast_id AND gp.group_id = $1`,
      [req.params.id]
    );

    res.json({
      episodes: result.rows,
      total: parseInt(totalResult.rows[0].count),
      page,
      limit,
      group: groupResult.rows[0],
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch group feed' });
  }
});

// GET /api/groups/podcast/:podcastId — which groups contain this podcast
router.get('/podcast/:podcastId', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT g.* FROM groups g
       JOIN group_podcasts gp ON gp.group_id = g.id
       WHERE g.user_id = $1 AND gp.podcast_id = $2`,
      [req.user.id, req.params.podcastId]
    );
    res.json({ groups: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch groups for podcast' });
  }
});

module.exports = router;
