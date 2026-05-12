// src/store/playerStore.ts
import { create } from 'zustand';
import { Episode } from '@/types';
import { episodesApi } from '@/lib/api';

const STORAGE_KEY = 'linecaster_last_episode';

function loadLastEpisode(): Episode | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLastEpisode(episode: Episode) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(episode));
  } catch {}
}

interface PlayerStore {
  episode: Episode | null;
  queue: Episode[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  audioRef: HTMLAudioElement | null;

  setAudioRef: (ref: HTMLAudioElement) => void;
  play: (episode: Episode, queue?: Episode[]) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (rate: number) => void;
  skipForward: (sec?: number) => void;
  skipBackward: (sec?: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setCurrentTime: (time: number) => void;
  setDuration: (dur: number) => void;
  saveProgress: () => void;
}

let progressSaveTimeout: ReturnType<typeof setTimeout> | null = null;

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  episode: loadLastEpisode(),
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  isMuted: false,
  playbackRate: 1,
  audioRef: null,

  setAudioRef: (ref) => set({ audioRef: ref }),

  play: (episode, queue) => {
    const { audioRef } = get();
    const newQueue = queue || [episode];
    const idx = newQueue.findIndex((e) => e.id === episode.id);

    saveLastEpisode(episode);

    set({
      episode,
      queue: newQueue,
      queueIndex: idx,
      isPlaying: true,
      currentTime: 0,
      duration: 0,
    });

    if (audioRef) {
      audioRef.src = episode.audio_url;
      const startPosition = episode.playback_position || 0;
      audioRef.load();
      audioRef.onloadedmetadata = () => {
        if (startPosition > 10) audioRef.currentTime = startPosition;
        audioRef.play().catch(console.error);
      };
    }
  },

  togglePlay: () => {
    const { isPlaying, audioRef, episode } = get();
    if (!audioRef || !episode) return;

    // If audio has no src yet (e.g. restored from localStorage), load it first
    if (!audioRef.src || audioRef.src === window.location.href) {
      audioRef.src = episode.audio_url;
      const startPosition = episode.playback_position || 0;
      audioRef.load();
      audioRef.onloadedmetadata = () => {
        if (startPosition > 10) audioRef.currentTime = startPosition;
        audioRef.play().catch(console.error);
        set({ isPlaying: true });
      };
      return;
    }

    if (isPlaying) {
      audioRef.pause();
      set({ isPlaying: false });
    } else {
      audioRef.play().catch(console.error);
      set({ isPlaying: true });
    }
  },

  pause: () => {
    const { audioRef } = get();
    audioRef?.pause();
    set({ isPlaying: false });
  },

  resume: () => {
    const { audioRef } = get();
    audioRef?.play().catch(console.error);
    set({ isPlaying: true });
  },

  seek: (time) => {
    const { audioRef } = get();
    if (audioRef) audioRef.currentTime = time;
    set({ currentTime: time });
  },

  setVolume: (vol) => {
    const { audioRef } = get();
    if (audioRef) audioRef.volume = vol;
    set({ volume: vol, isMuted: vol === 0 });
  },

  toggleMute: () => {
    const { audioRef, isMuted, volume } = get();
    if (!audioRef) return;
    if (isMuted) {
      audioRef.volume = volume || 0.8;
      set({ isMuted: false });
    } else {
      audioRef.volume = 0;
      set({ isMuted: true });
    }
  },

  setPlaybackRate: (rate) => {
    const { audioRef } = get();
    if (audioRef) audioRef.playbackRate = rate;
    set({ playbackRate: rate });
  },

  skipForward: (sec = 30) => {
    const { audioRef, duration } = get();
    if (!audioRef) return;
    audioRef.currentTime = Math.min(audioRef.currentTime + sec, duration);
  },

  skipBackward: (sec = 15) => {
    const { audioRef } = get();
    if (!audioRef) return;
    audioRef.currentTime = Math.max(audioRef.currentTime - sec, 0);
  },

  nextTrack: () => {
    const { queue, queueIndex } = get();
    if (queueIndex < queue.length - 1) {
      get().play(queue[queueIndex + 1], queue);
    }
  },

  prevTrack: () => {
    const { queue, queueIndex, currentTime } = get();
    if (currentTime > 5) {
      get().seek(0);
    } else if (queueIndex > 0) {
      get().play(queue[queueIndex - 1], queue);
    }
  },

  setCurrentTime: (time) => {
    set({ currentTime: time });

    // Debounced progress save
    if (progressSaveTimeout) clearTimeout(progressSaveTimeout);
    progressSaveTimeout = setTimeout(() => get().saveProgress(), 5000);
  },

  setDuration: (dur) => set({ duration: dur }),

  saveProgress: async () => {
    const { episode, currentTime, duration } = get();
    if (!episode || !currentTime) return;
    const completed = duration > 0 && currentTime / duration > 0.9;
    try {
      await episodesApi.updateProgress(episode.id, {
        position: Math.floor(currentTime),
        duration: duration ? Math.floor(duration) : undefined,
        completed,
      });
    } catch {
      // Silent fail
    }
  },
}));
