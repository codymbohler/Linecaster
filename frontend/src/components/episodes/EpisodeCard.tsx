// src/components/episodes/EpisodeCard.tsx
import { useState } from 'react';
import { Play, Pause, Bookmark, BookmarkCheck, Plus, MoreHorizontal } from 'lucide-react';
import { Episode, Playlist } from '@/types';
import { usePlayerStore } from '@/store/playerStore';
import { episodesApi, playlistsApi } from '@/lib/api';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { formatDurationHuman, formatRelativeDate, stripHtml, cn } from '@/lib/utils';

interface EpisodeCardProps {
  episode: Episode;
  queue?: Episode[];
  compact?: boolean;
  showPodcast?: boolean;
}

export default function EpisodeCard({ episode, queue, compact, showPodcast = true }: EpisodeCardProps) {
  const { play, episode: currentEpisode, isPlaying, togglePlay } = usePlayerStore();
  const qc = useQueryClient();
  const [showMenu, setShowMenu] = useState(false);
  const [isSaved, setIsSaved] = useState(episode.is_saved || false);

  const isCurrentEpisode = currentEpisode?.id === episode.id;
  const image = episode.image_url || episode.podcast_image_url;
  const progress = episode.playback_position && episode.duration
    ? (episode.playback_position / episode.duration) * 100
    : 0;

  const { data: playlists } = useQuery({
    queryKey: ['playlists'],
    queryFn: () => playlistsApi.list().then((r) => r.data.playlists),
    enabled: showMenu,
  });

  const handlePlay = () => {
    if (isCurrentEpisode) {
      togglePlay();
    } else {
      play(episode, queue || [episode]);
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const prev = isSaved;
    setIsSaved(!prev);
    try {
      await episodesApi.toggleSave(episode.id);
      qc.invalidateQueries({ queryKey: ['saved'] });
    } catch {
      setIsSaved(prev);
    }
  };

  const handleAddToPlaylist = async (playlistId: string) => {
    try {
      await playlistsApi.addEpisode(playlistId, episode.id);
      setShowMenu(false);
      qc.invalidateQueries({ queryKey: ['playlist', playlistId] });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div
      className={cn(
        'group relative flex items-start gap-3 p-3 rounded-xl transition-all duration-150 hover:bg-white/5',
        isCurrentEpisode && 'bg-accent/5 hover:bg-accent/8'
      )}
    >
      {/* Artwork */}
      <div className="relative flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden bg-surface-3">
        {image && <img src={image} alt="" className="w-full h-full object-cover" />}
        <button
          onClick={handlePlay}
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-black/60 transition-opacity',
            isCurrentEpisode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          )}
        >
          {isCurrentEpisode && isPlaying ? (
            <Pause className="w-5 h-5 text-white fill-white" />
          ) : (
            <Play className="w-5 h-5 text-white fill-white translate-x-0.5" />
          )}
        </button>
        {/* Progress bar */}
        {progress > 0 && !episode.playback_completed && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40">
            <div className="h-full bg-accent" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {showPodcast && episode.podcast_title && (
          <p className="text-xs text-text-muted truncate mb-0.5">{episode.podcast_title}</p>
        )}
        <p className={cn(
          'font-body font-medium text-text-primary line-clamp-2 leading-snug',
          compact ? 'text-sm' : 'text-sm'
        )}>
          {episode.title}
        </p>
        {!compact && (
          <p className="text-xs text-text-secondary mt-1 line-clamp-2 leading-relaxed">
            {stripHtml(episode.description)}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-xs text-text-muted">{formatRelativeDate(episode.published_at)}</span>
          {episode.duration && (
            <>
              <span className="text-text-muted/40">·</span>
              <span className="text-xs text-text-muted">{formatDurationHuman(episode.duration)}</span>
            </>
          )}
          {episode.playback_completed && (
            <>
              <span className="text-text-muted/40">·</span>
              <span className="text-xs text-accent/70">Played</span>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleSave}
          className={cn(
            'w-7 h-7 flex items-center justify-center rounded transition-colors',
            isSaved ? 'text-accent' : 'text-text-muted hover:text-text-primary'
          )}
        >
          {isSaved ? (
            <BookmarkCheck className="w-3.5 h-3.5" />
          ) : (
            <Bookmark className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
            className="w-7 h-7 flex items-center justify-center rounded text-text-muted hover:text-text-primary transition-colors"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-8 z-20 bg-surface-3 border border-border rounded-xl shadow-2xl py-1 w-48 animate-fade-in">
                <p className="px-3 py-1.5 text-xs text-text-muted font-mono uppercase tracking-wider">
                  Add to playlist
                </p>
                {playlists?.map((pl: Playlist) => (
                  <button
                    key={pl.id}
                    onClick={() => handleAddToPlaylist(pl.id)}
                    className="w-full text-left px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
                  >
                    {pl.name}
                  </button>
                ))}
                {(!playlists || playlists.length === 0) && (
                  <p className="px-3 py-2 text-sm text-text-muted">No playlists yet</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
