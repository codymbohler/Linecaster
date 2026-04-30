// src/services/rssService.js
const Parser = require('rss-parser');
const pool = require('../db/pool');

const parser = new Parser({
  customFields: {
    feed: [
      ['itunes:author', 'itunesAuthor'],
      ['itunes:image', 'itunesImage'],
      ['itunes:category', 'itunesCategory'],
    ],
    item: [
      ['itunes:duration', 'itunesDuration'],
      ['itunes:image', 'itunesImage'],
      ['itunes:season', 'itunesSeason'],
      ['itunes:episode', 'itunesEpisode'],
      ['itunes:episodeType', 'itunesEpisodeType'],
      'enclosure',
    ],
  },
  timeout: 15000,
  headers: {
    'User-Agent': 'Linecaster/1.0 (+https://linecaster.app)',
  },
});

function parseDuration(durationStr) {
  if (!durationStr) return null;
  const str = String(durationStr).trim();
  // Already in seconds
  if (/^\d+$/.test(str)) return parseInt(str);
  // HH:MM:SS or MM:SS
  const parts = str.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
}

function getImageUrl(item, feedImageUrl) {
  if (item.itunesImage) {
    if (typeof item.itunesImage === 'string') return item.itunesImage;
    if (item.itunesImage?.$ ?.href) return item.itunesImage.$.href;
  }
  if (item.image?.url) return item.image.url;
  return feedImageUrl || null;
}

async function fetchAndStorePodcast(rssUrl) {
  let feed;
  try {
    feed = await parser.parseURL(rssUrl);
  } catch (err) {
    throw new Error(`Failed to parse RSS feed: ${err.message}`);
  }

  const feedImage =
    feed.image?.url ||
    (typeof feed.itunesImage === 'string'
      ? feed.itunesImage
      : feed.itunesImage?.$ ?.href) ||
    null;

  const itunesCategory =
    feed.itunesCategory?.[0]?.$ ?.text ||
    (typeof feed.itunesCategory === 'string' ? feed.itunesCategory : null);

  // Upsert podcast
  const podcastResult = await pool.query(
    `INSERT INTO podcasts (rss_url, title, description, author, image_url, website_url, language, category, last_fetched_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
     ON CONFLICT (rss_url) DO UPDATE SET
       title = EXCLUDED.title,
       description = EXCLUDED.description,
       author = EXCLUDED.author,
       image_url = EXCLUDED.image_url,
       website_url = EXCLUDED.website_url,
       language = EXCLUDED.language,
       category = EXCLUDED.category,
       last_fetched_at = NOW(),
       updated_at = NOW()
     RETURNING *`,
    [
      rssUrl,
      feed.title || 'Untitled Podcast',
      feed.description || feed.itunes?.summary || null,
      feed.itunesAuthor || feed.author || feed.managingEditor || null,
      feedImage,
      feed.link || null,
      feed.language || null,
      itunesCategory,
    ]
  );

  const podcast = podcastResult.rows[0];

  // Upsert episodes
  const items = (feed.items || []).slice(0, 500); // cap at 500 episodes
  let insertedCount = 0;

  for (const item of items) {
    const audioUrl = item.enclosure?.url || item.link;
    if (!audioUrl) continue;

    const guid = item.guid || item.id || item.link;
    if (!guid) continue;

    const duration = parseDuration(item.itunesDuration);
    const imageUrl = getImageUrl(item, feedImage);
    const publishedAt = item.pubDate ? new Date(item.pubDate) : null;

    try {
      await pool.query(
        `INSERT INTO episodes (podcast_id, guid, title, description, audio_url, duration, duration_str, image_url, published_at, season, episode_number, episode_type)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (podcast_id, guid) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           audio_url = EXCLUDED.audio_url,
           duration = EXCLUDED.duration,
           duration_str = EXCLUDED.duration_str,
           image_url = EXCLUDED.image_url,
           published_at = EXCLUDED.published_at`,
        [
          podcast.id,
          guid,
          item.title || 'Untitled Episode',
          item.contentSnippet || item.content || item.itunes?.summary || null,
          audioUrl,
          duration,
          item.itunesDuration || null,
          imageUrl,
          publishedAt,
          item.itunesSeason ? parseInt(item.itunesSeason) : null,
          item.itunesEpisode ? parseInt(item.itunesEpisode) : null,
          item.itunesEpisodeType || 'full',
        ]
      );
      insertedCount++;
    } catch (err) {
      // Skip malformed episodes
    }
  }

  // Update episode count
  await pool.query(
    `UPDATE podcasts SET episode_count = (
      SELECT COUNT(*) FROM episodes WHERE podcast_id = $1
    ) WHERE id = $1`,
    [podcast.id]
  );

  return { podcast, episodesProcessed: insertedCount };
}

async function refreshAllPodcasts() {
  const result = await pool.query('SELECT id, rss_url, title FROM podcasts');
  console.log(`[RSS] Refreshing ${result.rows.length} podcasts...`);

  let success = 0;
  let failed = 0;

  for (const podcast of result.rows) {
    try {
      await fetchAndStorePodcast(podcast.rss_url);
      success++;
    } catch (err) {
      failed++;
      console.error(`[RSS] Failed to refresh "${podcast.title}": ${err.message}`);
    }
  }

  console.log(`[RSS] Refresh complete: ${success} succeeded, ${failed} failed`);
}

module.exports = { fetchAndStorePodcast, refreshAllPodcasts };
