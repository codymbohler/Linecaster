// src/components/player/PlayerBar.tsx
import { usePlayerStore } from '@/store/playerStore';
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Rewind, FastForward, ChevronDown
} from 'lucide-react';
import { formatDuration } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

export default function PlayerBar() {
  const {
    episode, isPlaying, currentTime, duration, volume, isMuted, playbackRate,
    togglePlay, seek, setVolume, toggleMute, setPlaybackRate,
    skipForward, skipBackward, nextTrack, prevTrack,
  } = usePlayerStore();

  if (!episode) return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const image = episode.image_url || episode.podcast_image_url;
  const nextRate = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(playbackRate) + 1) % PLAYBACK_RATES.length];

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border"
      style={{
        background: 'rgba(13,13,15,0.96)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
    >
      {/* Progress bar */}
      <div className="relative h-0.5 bg-white/10 group cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          seek(pct * duration);
        }}
      >
        <div
          className="absolute inset-y-0 left-0 bg-accent transition-none"
          style={{ width: `${progress}%` }}
        />
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          step={1}
          onChange={(e) => seek(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
          style={{ height: '100%' }}
        />
      </div>

      <div className="flex items-center gap-4 px-4 h-[87px]">
        {/* Episode info */}
        <div className="flex items-center gap-3 w-56 min-w-0">
          <div className="w-12 h-12 rounded-md overflow-hidden bg-surface-3 flex-shrink-0">
            {image ? (
              <img src={image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-surface-4" />
            )}
          </div>
          <div className="min-w-0">
            <Link
              to={`/podcasts/${episode.podcast_id}`}
              className="block text-xs text-text-muted hover:text-accent transition-colors truncate"
            >
              {episode.podcast_title}
            </Link>
            <p className="text-sm font-body font-medium text-text-primary truncate leading-snug mt-0.5">
              {episode.title}
            </p>
          </div>
        </div>

        {/* Main controls */}
        <div className="flex-1 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={prevTrack}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={() => skipBackward(15)}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
            >
              <Rewind className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 text-black fill-black" />
              ) : (
                <Play className="w-4 h-4 text-black fill-black translate-x-0.5" />
              )}
            </button>
            <button
              onClick={() => skipForward(30)}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
            >
              <FastForward className="w-4 h-4" />
            </button>
            <button
              onClick={nextTrack}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
            <span className="w-10 text-right">{formatDuration(currentTime)}</span>
            <span>/</span>
            <span className="w-10">{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Right controls */}
        <div className="w-56 flex items-center justify-end gap-3">
          {/* Playback rate */}
          <button
            onClick={() => setPlaybackRate(nextRate)}
            className="text-xs font-mono text-text-secondary hover:text-accent transition-colors px-2 py-1 rounded border border-border hover:border-accent/30"
          >
            {playbackRate}x
          </button>

          {/* Volume */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="text-text-secondary hover:text-text-primary transition-colors"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-20"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
