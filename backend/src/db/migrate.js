// src/db/migrate.js
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const migrations = `
  CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

  -- Users
  CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Podcasts (shared across all users)
  CREATE TABLE IF NOT EXISTS podcasts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rss_url VARCHAR(1000) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    author VARCHAR(255),
    image_url VARCHAR(1000),
    website_url VARCHAR(1000),
    language VARCHAR(20),
    category VARCHAR(255),
    last_fetched_at TIMESTAMPTZ,
    episode_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Episodes (shared)
  CREATE TABLE IF NOT EXISTS episodes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    podcast_id UUID NOT NULL REFERENCES podcasts(id) ON DELETE CASCADE,
    guid VARCHAR(1000) NOT NULL,
    title VARCHAR(1000) NOT NULL,
    description TEXT,
    audio_url VARCHAR(1000) NOT NULL,
    duration INTEGER, -- seconds
    duration_str VARCHAR(20),
    image_url VARCHAR(1000),
    published_at TIMESTAMPTZ,
    season INTEGER,
    episode_number INTEGER,
    episode_type VARCHAR(20) DEFAULT 'full',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(podcast_id, guid)
  );

  -- User <-> Podcast subscriptions
  CREATE TABLE IF NOT EXISTS user_podcasts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    podcast_id UUID NOT NULL REFERENCES podcasts(id) ON DELETE CASCADE,
    subscribed_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, podcast_id)
  );

  -- Episode playback positions
  CREATE TABLE IF NOT EXISTS playback_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
    position INTEGER DEFAULT 0, -- seconds
    duration INTEGER,
    completed BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, episode_id)
  );

  -- Playlists
  CREATE TABLE IF NOT EXISTS playlists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    image_url VARCHAR(1000),
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Playlist episodes
  CREATE TABLE IF NOT EXISTS playlist_episodes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    playlist_id UUID NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
    episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(playlist_id, episode_id)
  );

  -- Saved (liked) episodes
  CREATE TABLE IF NOT EXISTS saved_episodes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, episode_id)
  );

  -- Indexes
  CREATE INDEX IF NOT EXISTS idx_episodes_podcast_id ON episodes(podcast_id);
  CREATE INDEX IF NOT EXISTS idx_episodes_published_at ON episodes(published_at DESC);
  CREATE INDEX IF NOT EXISTS idx_user_podcasts_user_id ON user_podcasts(user_id);
  CREATE INDEX IF NOT EXISTS idx_playback_progress_user ON playback_progress(user_id);
  CREATE INDEX IF NOT EXISTS idx_playlist_episodes_playlist ON playlist_episodes(playlist_id, position);
  CREATE INDEX IF NOT EXISTS idx_saved_episodes_user ON saved_episodes(user_id);
`;

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('Running migrations...');
    await client.query(migrations);
    console.log('✅ Migrations complete');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
