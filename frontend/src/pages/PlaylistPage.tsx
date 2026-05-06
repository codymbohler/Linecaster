// src/pages/PlaylistPage.tsx
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Play, ListMusic, Pencil, Trash2, Loader2, Check, X } from 'lucide-react';
import { playlistsApi } from '@/lib/api';
import { usePlayerStore } from '@/store/playerStore';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Episode } from '@/types';
import { cn } from '@/lib/utils';

export default function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { play } = usePlayerStore();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['playlist', id],
    queryFn: () => playlistsApi.get(id!).then((r) => r.data),
    enabled: !!id,
  });

  const playlist = data?.playlist;
  const episodes: Episode[] = data?.episodes || [];

  const startEdit = () => {
    setEditName(playlist?.name || '');
    setEditDesc(playlist?.description || '');
    setEditing(true);
  };

  const handleSave = async () => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await playlistsApi.update(id!, { name: editName.trim(), description: editDesc.trim() || undefined });
      qc.invalidateQueries({ queryKey: ['playlist', id] });
      qc.invalidateQueries({ queryKey: ['playlists'] });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${playlist?.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await playlistsApi.delete(id!);
      qc.invalidateQueries({ queryKey: ['playlists'] });
      navigate('/playlists');
    } finally {
      setDeleting(false);
    }
  };

  const handleRemoveEpisode = async (episodeId: string) => {
    await playlistsApi.removeEpisode(id!, episodeId);
    qc.invalidateQueries({ queryKey: ['playlist', id] });
    qc.invalidateQueries({ queryKey: ['playlists'] });
  };

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-5 h-5 text-accent animate-spin" />
    </div>
  );

  if (error || !playlist) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <p className="text-text-muted">Playlist not found.</p>
      <button onClick={() => navigate('/playlists')} className="text-sm text-accent hover:underline">Back to playlists</button>
    </div>
  );

  const coverImage = episodes[0]?.image_url || episodes[0]?.podcast_image_url || null;

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <div className="relative">
        {coverImage && (
          <div
            className="absolute inset-0 opacity-15 blur-3xl scale-110"
            style={{ backgroundImage: `url(${coverImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
          />
        )}
        <div className="relative px-8 pt-10 pb-8 flex gap-6 items-end">
          {/* Cover mosaic */}
          <div className="w-40 h-40 flex-shrink-0 rounded-2xl overflow-hidden bg-surface-2 border border-border shadow-2xl">
            {episodes.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center">
                <ListMusic className="w-12 h-12 text-text-muted/30" />
              </div>
            ) : episodes.length < 4 ? (
              <img src={episodes[0].image_url || episodes[0].podcast_image_url || ''} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="grid grid-cols-2 w-full h-full">
                {episodes.slice(0, 4).map((ep, i) => (
                  <img key={i} src={ep.image_url || ep.podcast_image_url || ''} alt="" className="w-full h-full object-cover" />
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 pb-1">
            <p className="text-xs font-mono text-text-muted uppercase tracking-widest mb-2">Playlist</p>

            {editing ? (
              <div className="space-y-2 mb-4">
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-surface-3 border border-border rounded-xl px-3 py-2 text-lg font-display font-600 text-text-primary focus:border-accent/40 transition-all"
                />
                <input
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Add a description…"
                  className="w-full bg-surface-3 border border-border rounded-xl px-3 py-2 text-sm text-text-secondary placeholder:text-text-muted focus:border-accent/40 transition-all"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={saving || !editName.trim()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-black text-xs font-600 rounded-lg disabled:opacity-50 transition-all"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Save
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-text-muted text-xs rounded-lg hover:text-text-primary transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="font-display font-700 text-3xl text-text-primary leading-tight mb-1">{playlist.name}</h1>
                {playlist.description && (
                  <p className="text-text-secondary text-sm mb-4 line-clamp-2">{playlist.description}</p>
                )}
              </>
            )}

            {!editing && (
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => episodes.length > 0 && play(episodes[0], episodes)}
                  disabled={episodes.length === 0}
                  className="flex items-center gap-2 px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-full hover:bg-accent-dim active:scale-[0.97] disabled:opacity-40 transition-all"
                >
                  <Play className="w-4 h-4 fill-black" />
                  Play all
                </button>
                <button
                  onClick={startEdit}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-secondary hover:border-white/20 hover:text-text-primary transition-all"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-muted hover:border-red-500/30 hover:text-red-400 transition-all"
                >
                  {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-8 pb-10 max-w-4xl mx-auto">
        {/* Stats */}
        <div className="flex items-center gap-4 text-xs text-text-muted font-mono mb-6 py-4 border-y border-border">
          <span>{episodes.length} episode{episodes.length !== 1 ? 's' : ''}</span>
          <span>·</span>
          <span>{playlist.is_public ? 'Public' : 'Private'}</span>
        </div>

        {/* Episodes */}
        {episodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ListMusic className="w-10 h-10 text-text-muted/30 mb-3" />
            <p className="text-text-secondary text-sm">This playlist is empty.</p>
            <p className="text-text-muted text-xs mt-1">Save episodes from your feed to add them here.</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {episodes.map((ep) => (
              <div key={ep.id} className="group/row relative">
                <EpisodeCard episode={ep} queue={episodes} />
                <button
                  onClick={() => handleRemoveEpisode(ep.id)}
                  className="absolute top-3 right-14 opacity-0 group-hover/row:opacity-100 w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-red-400 hover:bg-red-400/10 transition-all"
                  title="Remove from playlist"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
