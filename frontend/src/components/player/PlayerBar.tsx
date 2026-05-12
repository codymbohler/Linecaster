// src/components/player/PlayerBar.tsx
import { useState, useRef } from 'react';
import { usePlayerStore } from '@/store/playerStore';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { formatDuration } from '@/lib/utils';
import { Link } from 'react-router-dom';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

const formatHMS = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

export default function PlayerBar() {
  const {
    episode, isPlaying, currentTime, duration, volume, isMuted, playbackRate,
    togglePlay, seek, setVolume, toggleMute, setPlaybackRate,
    skipForward, skipBackward, nextTrack, prevTrack,
  } = usePlayerStore();

  const [hoverPct, setHoverPct] = useState<number | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const volumePct = (isMuted ? 0 : volume) * 100;
  const image = episode?.image_url || episode?.podcast_image_url;
  const nextRate = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(playbackRate) + 1) % PLAYBACK_RATES.length];

  const handleProgressMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!episode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPct(pct);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!episode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    seek(pct * duration);
  };

  // Idle state — episode loaded from last session but not yet playing
  if (!episode) {
    return (
      <div
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-border"
        style={{
          background: 'rgba(13,13,15,0.96)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <div className="h-1 bg-white/10" />
        <div className="hidden md:flex items-center gap-4 px-4 h-[87px]">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-12 h-12 rounded-md bg-surface-3 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-sm text-text-muted">No episode playing</p>
              <p className="text-xs text-text-muted/50 mt-0.5">Select an episode to begin</p>
            </div>
          </div>
          <div className="flex-shrink-0 flex flex-col items-center gap-1.5 opacity-30 pointer-events-none">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8" />
              <div className="w-10 h-8" />
              <div className="w-10 h-10 rounded-full bg-accent/40" />
              <div className="w-10 h-8" />
              <div className="w-8 h-8" />
            </div>
            <p className="text-xs font-mono text-text-muted">0:00:00 / 0:00:00</p>
          </div>
          <div className="flex-1" />
        </div>
        <div className="md:hidden flex flex-col px-4 py-3">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1 font-mono text-xs text-text-muted opacity-30 pointer-events-none">
              <span>0:00:00</span>
              <span>/</span>
              <span>0:00:00</span>
            </div>
            <div className="flex items-center gap-3 opacity-30 pointer-events-none">
              <div className="w-8 h-8" />
              <div className="w-10 h-8" />
              <div className="w-12 h-12 rounded-full bg-accent/40" />
              <div className="w-10 h-8" />
              <div className="w-8 h-8" />
            </div>
            <div className="flex items-center gap-2 opacity-30 pointer-events-none">
              <div className="w-8 h-6 rounded border border-border" />
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4" />
                <div className="w-16 h-4 rounded-full border border-white/60" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-md bg-surface-3 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-sm text-text-muted">No episode playing</p>
              <p className="text-xs text-text-muted/50 mt-1">Select an episode to begin</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
      <div
        ref={progressRef}
        className="relative h-1 bg-white/10 cursor-pointer group"
        onClick={handleProgressClick}
        onMouseMove={handleProgressMouseMove}
        onMouseLeave={() => setHoverPct(null)}
      >
        {/* Filled portion */}
        <div
          className="absolute inset-y-0 left-0 bg-accent transition-none"
          style={{ width: `${progress}%` }}
        />

        {/* Permanent yellow dot at current playback position */}
        {duration > 0 && (
          <div
            className="absolute top-1/2 w-3 h-3 rounded-full bg-accent pointer-events-none shadow-md"
            style={{ left: `${progress}%`, transform: 'translateX(-50%) translateY(-50%)' }}
          />
        )}

        {/* Hover time tooltip — follows mouse, no dot */}
        {hoverPct !== null && duration > 0 && (
          <div
            className="absolute -top-7 px-1.5 py-0.5 bg-surface-3 border border-border rounded text-xs font-mono text-text-primary pointer-events-none"
            style={{
              left: `${hoverPct * 100}%`,
              transform: 'translateX(-50%)',
            }}
          >
            {formatDuration(hoverPct * duration)}
          </div>
        )}

        {/* Invisible range for keyboard/accessibility */}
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

      <div className="hidden md:flex items-center gap-4 px-4 h-[87px]">

        {/* Episode info */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Link
            to={`/podcasts/${episode.podcast_id}`}
            className="w-12 h-12 rounded-md overflow-hidden bg-surface-3 flex-shrink-0 hover:ring-2 hover:ring-accent/40 transition-all"
          >
            {image ? (
              <img src={image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-surface-4" />
            )}
          </Link>
          <div className="min-w-0">
            <p className="text-sm font-body font-medium text-text-primary leading-snug truncate">
              {episode.title}
            </p>
            {episode.podcast_title && (
              <Link
                to={`/podcasts/${episode.podcast_id}`}
                className="text-xs text-text-secondary hover:text-accent transition-colors truncate block mt-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {episode.podcast_title}
              </Link>
            )}
          </div>
        </div>

        {/* Main controls */}
        <div className="flex-shrink-0 flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">

            {/* Previous track */}
            <button
              onClick={prevTrack}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
              title="Previous"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            {/* ◁ −30 */}
            <button
              onClick={() => skipBackward(30)}
              className="flex items-center gap-1.5 px-1 py-1 text-text-secondary hover:text-text-primary transition-colors"
              title="Back 30 seconds"
            >
              <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                <polygon points="9,1 1,7 9,13" />
              </svg>
              <span className="text-xs font-mono leading-none">−30</span>
            </button>

            {/* Play / Pause */}
            <button
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" style={{ color: '#ffffff', fill: '#ffffff' }} />
              ) : (
                <Play className="w-4 h-4 translate-x-0.5" style={{ color: '#ffffff', fill: '#ffffff' }} />
              )}
            </button>

            {/* +30 ▷ */}
            <button
              onClick={() => skipForward(30)}
              className="flex items-center gap-1.5 px-1 py-1 text-text-secondary hover:text-text-primary transition-colors"
              title="Forward 30 seconds"
            >
              <span className="text-xs font-mono leading-none">+30</span>
              <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                <polygon points="1,1 9,7 1,13" />
              </svg>
            </button>

            {/* Next track */}
            <button
              onClick={nextTrack}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
              title="Next"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex-1 flex items-center justify-end gap-4">
          {/* Timer */}
          <div className="flex items-center gap-1.5 text-xs font-mono text-text-secondary">
            <span className="tabular-nums">{formatHMS(currentTime)}</span>
            <span>/</span>
            <span className="tabular-nums">{formatHMS(duration)}</span>
          </div>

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
              className="text-text-secondary hover:text-text-primary transition-colors flex-shrink-0"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Custom volume bar with yellow dot thumb */}
            <div className="relative w-24 h-5 flex items-center">
              {/* Track */}
              <div
                className="absolute inset-x-0 h-[5px] rounded-full border border-white/60 overflow-hidden"
                style={{ background: 'rgba(13,13,15,1)' }}
              >
                <div
                  className="h-full bg-accent rounded-full transition-none"
                  style={{ width: `${volumePct}%` }}
                />
              </div>
              {/* Yellow dot thumb */}
              <div
                className="absolute w-3 h-3 rounded-full bg-accent shadow pointer-events-none"
                style={{
                  left: `calc(${volumePct}% - 6px)`,
                }}
              />
              {/* Invisible range on top */}
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
          </div>
        </div>

      </div>

      {/* Mobile layout */}
      <div className="md:hidden flex flex-col px-4 py-3">
        {/* Controls row */}
        <div className="flex items-center justify-between gap-2 mb-3">
          {/* Timer on left */}
          <div className="flex items-center gap-1 font-mono text-xs text-text-secondary">
            <span className="tabular-nums">{formatHMS(currentTime)}</span>
            <span>/</span>
            <span className="tabular-nums">{formatHMS(duration)}</span>
          </div>

          {/* Play/pause and skip buttons in center */}
          <div className="flex items-center gap-3">
            {/* Previous track */}
            <button
              onClick={prevTrack}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
              title="Previous"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            {/* ◁ −30 */}
            <button
              onClick={() => skipBackward(30)}
              className="flex items-center gap-1 px-2 py-1 text-text-secondary hover:text-text-primary transition-colors"
              title="Back 30 seconds"
            >
              <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                <polygon points="9,1 1,7 9,13" />
              </svg>
              <span className="text-xs font-mono leading-none">30</span>
            </button>

            {/* Play / Pause */}
            <button
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-accent flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" style={{ color: '#ffffff', fill: '#ffffff' }} />
              ) : (
                <Play className="w-5 h-5 translate-x-0.5" style={{ color: '#ffffff', fill: '#ffffff' }} />
              )}
            </button>

            {/* +30 ▷ */}
            <button
              onClick={() => skipForward(30)}
              className="flex items-center gap-1 px-2 py-1 text-text-secondary hover:text-text-primary transition-colors"
              title="Forward 30 seconds"
            >
              <span className="text-xs font-mono leading-none">30</span>
              <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                <polygon points="1,1 9,7 1,13" />
              </svg>
            </button>

            {/* Next track */}
            <button
              onClick={nextTrack}
              className="w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors"
              title="Next"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Speed and volume on right */}
          <div className="flex items-center gap-2">
            {/* Playback rate */}
            <button
              onClick={() => setPlaybackRate(nextRate)}
              className="font-mono text-xs text-text-secondary hover:text-accent transition-colors px-2 py-1 rounded border border-border hover:border-accent/30"
            >
              {playbackRate}x
            </button>

            {/* Volume */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleMute}
                className="text-text-secondary hover:text-text-primary transition-colors flex-shrink-0"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {/* Custom volume bar with yellow dot thumb */}
              <div className="relative w-16 h-4 flex items-center">
                {/* Track */}
                <div
                  className="absolute inset-x-0 h-[5px] rounded-full border border-white/60 overflow-hidden"
                  style={{ background: 'rgba(13,13,15,1)' }}
                >
                  <div
                    className="h-full bg-accent rounded-full transition-none"
                    style={{ width: `${volumePct}%` }}
                  />
                </div>
                {/* Yellow dot thumb */}
                <div
                  className="absolute w-2.5 h-2.5 rounded-full bg-accent shadow pointer-events-none"
                  style={{
                    left: `calc(${volumePct}% - 5px)`,
                  }}
                />
                {/* Invisible range on top */}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Episode info at bottom */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/podcasts/${episode.podcast_id}`}
            className="w-12 h-12 rounded-md overflow-hidden bg-surface-3 flex-shrink-0 hover:ring-2 hover:ring-accent/40 transition-all"
          >
            {image ? (
              <img src={image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-surface-4" />
            )}
          </Link>
          <div className="min-w-0">
            <p className="text-sm font-body font-medium text-text-primary leading-snug truncate">
              {episode.title}
            </p>
            {episode.podcast_title && (
              <Link
                to={`/podcasts/${episode.podcast_id}`}
                className="text-xs text-text-secondary hover:text-accent transition-colors truncate block mt-1"
                onClick={(e) => e.stopPropagation()}
              >
                {episode.podcast_title}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
