// src/types/index.ts

export interface User {
  id: string;
  email: string;
  username: string;
  avatar_url?: string;
  created_at: string;
}

export interface Podcast {
  id: string;
  rss_url: string;
  title: string;
  description?: string;
  author?: string;
  image_url?: string;
  website_url?: string;
  language?: string;
  category?: string;
  episode_count: number;
  last_fetched_at?: string;
  subscribed?: boolean;
  subscribed_at?: string;
}

export interface Episode {
  id: string;
  podcast_id: string;
  guid: string;
  title: string;
  description?: string;
  audio_url: string;
  duration?: number;
  duration_str?: string;
  image_url?: string;
  published_at?: string;
  season?: number;
  episode_number?: number;
  episode_type?: string;
  // joined fields
  podcast_title?: string;
  podcast_image_url?: string;
  podcast_author?: string;
  // user-specific
  playback_position?: number;
  playback_completed?: boolean;
  is_saved?: boolean;
}

export interface Playlist {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  image_url?: string;
  is_public: boolean;
  episode_count: number;
  cover_image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  podcast_count: number;
  created_at: string;
  updated_at: string;
}

export interface PlayerState {
  episode: Episode | null;
  queue: Episode[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
}
