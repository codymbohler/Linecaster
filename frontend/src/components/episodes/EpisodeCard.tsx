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
  podcastTitle?: string;
  podcastImageUrl?: string;
}

export default function EpisodeCard({ episode, queue, compact, showPodcast = true, podcastTitle, podcastImageUrl }: EpisodeCardProps) {
  const { play, episode: currentEpisode, isPlaying, togglePlay } = usePlayerStore();
  const qc = useQueryClient();
  const [showMenu, setShowMenu] = useState(false);
  const [isSaved, setIsSaved] = useState(episode.is_saved || false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  // Enrich episode with podcast metadata if not already present
  const enrichedEpisode: Episode = {
    ...episode,
    podcast_title: episode.podcast_title || podcastTitle,
    podcast_image_url: episode.podcast_image_url || podcastImageUrl,
  };

  const isCurrentEpisode = currentEpisode?.id === episode.id;
  const image = enrichedEpisode.image_url || enrichedEpisode.podcast_image_url;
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
      const enrichedQueue = (queue || [episode]).map((ep) => ({
        ...ep,
        podcast_title: ep.podcast_title || podcastTitle,
        podcast_image_url: ep.podcast_image_url || podcastImageUrl,
      }));
      play(enrichedEpisode, enrichedQueue);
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

  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) return;
    try {
      const res = await playlistsApi.create({ name: newPlaylistName.trim() });
      const newPlaylist = res.data.playlist;
      await playlistsApi.addEpisode(newPlaylist.id, episode.id);
      qc.invalidateQueries({ queryKey: ['playlists'] });
      setShowMenu(false);
      setCreatingPlaylist(false);
      setNewPlaylistName('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleCardClick = () => {
    setShowFullDesc(!showFullDesc);
  };

  const handleCardDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    handlePlay();
  };

  return (
    <div
      onClick={handleCardClick}
      onDoubleClick={handleCardDoubleClick}
      className={cn(
        'group relative flex items-start gap-3 p-3 rounded-xl transition-all duration-150 hover:bg-white/5 cursor-pointer select-none',
        isCurrentEpisode && 'bg-accent/5 hover:bg-accent/8'
      )}
    >
      {/* Artwork */}
      <div className="relative flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden bg-surface-3">
        {image && <img src={image} alt="" className="w-full h-full object-cover" />}
        <button
          onClick={(e) => { e.stopPropagation(); handlePlay(); }}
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
        {!compact && episode.description && (
          <p className={cn(
            'text-xs text-text-secondary mt-1 leading-relaxed',
            !showFullDesc && 'line-clamp-2'
          )}>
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
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
      >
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
              <div className="fixed inset-0 z-10" onClick={() => { setShowMenu(false); setCreatingPlaylist(false); setNewPlaylistName(''); }} />
              <div className="absolute right-0 top-8 z-20 bg-surface-3 border border-border rounded-xl shadow-2xl py-1 w-52 animate-fade-in">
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

                <div className="mx-3 my-1 h-px bg-border" />

                {creatingPlaylist ? (
                  <div className="px-3 py-2 flex items-center gap-1.5">
                    <input
                      autoFocus
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleCreatePlaylist(); if (e.key === 'Escape') { setCreatingPlaylist(false); setNewPlaylistName(''); } }}
                      placeholder="Playlist name…"
                      className="flex-1 bg-surface-4 border border-border rounded-lg px-2 py-1 text-xs text-text-primary placeholder:text-text-muted focus:border-accent/40 outline-none min-w-0"
                    />
                    <button
                      onClick={handleCreatePlaylist}
                      disabled={!newPlaylistName.trim()}
                      className="text-xs text-accent hover:text-accent-dim disabled:opacity-40 flex-shrink-0 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); setCreatingPlaylist(true); }}
                    className="w-full text-left px-3 py-2 text-sm text-text-muted hover:text-accent hover:bg-white/5 transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New playlist
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
