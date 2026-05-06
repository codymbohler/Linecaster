// src/pages/PlaylistsPage.tsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ListMusic, Plus, Loader2, Lock, Globe, Trash2 } from 'lucide-react';
import { playlistsApi } from '@/lib/api';
import { Playlist } from '@/types';
import { formatRelativeDate } from '@/lib/utils';

function CreatePlaylistModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      await playlistsApi.create({ name: name.trim(), description: description.trim() || undefined, is_public: isPublic });
      qc.invalidateQueries({ queryKey: ['playlists'] });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create playlist.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-2 border border-border rounded-2xl shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-display font-600 text-text-primary">New Playlist</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors text-xl leading-none">×</button>
        </div>
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-1.5">Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Playlist"
              className="w-full bg-surface-3 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-1.5">Description <span className="normal-case text-text-muted/60">(optional)</span></label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this playlist about?"
              rows={3}
              className="w-full bg-surface-3 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all resize-none"
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setIsPublic(!isPublic)}
              className={`w-9 h-5 rounded-full transition-colors relative ${isPublic ? 'bg-accent' : 'bg-surface-4'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${isPublic ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-text-secondary">Make public</span>
          </label>
          {error && <p className="text-sm text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>}
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Creating…</> : 'Create Playlist'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function PlaylistsPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: () => playlistsApi.list().then((r) => r.data.playlists),
  });

  const playlists: Playlist[] = data || [];

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeleting(id);
    try {
      await playlistsApi.delete(id);
      qc.invalidateQueries({ queryKey: ['playlists'] });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="px-8 py-8 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-700 text-2xl text-text-primary">Playlists</h1>
          <p className="text-text-muted text-sm mt-1">{playlists.length} playlist{playlists.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim transition-all"
        >
          <Plus className="w-4 h-4" />
          New Playlist
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-5 h-5 text-accent animate-spin" />
        </div>
      ) : playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
            <ListMusic className="w-6 h-6 text-accent" />
          </div>
          <h2 className="font-display font-600 text-lg text-text-primary mb-2">No playlists yet</h2>
          <p className="text-text-secondary text-sm max-w-xs mb-6">Create a playlist to organise your favourite episodes.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim transition-all"
          >
            Create your first playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {playlists.map((pl) => (
            <div key={pl.id} className="group relative">
              <Link to={`/playlists/${pl.id}`} className="block">
                {/* Cover */}
                <div className="aspect-square rounded-xl overflow-hidden bg-surface-2 border border-border mb-3 group-hover:border-white/15 transition-colors">
                  {pl.cover_image_url ? (
                    <img src={pl.cover_image_url} alt={pl.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ListMusic className="w-8 h-8 text-text-muted/40" />
                    </div>
                  )}
                </div>
                <p className="font-body font-medium text-sm text-text-primary truncate">{pl.name}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  {pl.is_public ? (
                    <Globe className="w-3 h-3 text-text-muted" />
                  ) : (
                    <Lock className="w-3 h-3 text-text-muted" />
                  )}
                  <p className="text-xs text-text-muted">
                    {pl.episode_count} episode{pl.episode_count !== 1 ? 's' : ''} · {formatRelativeDate(pl.updated_at)}
                  </p>
                </div>
              </Link>
              {/* Delete button */}
              <button
                onClick={() => handleDelete(pl.id, pl.name)}
                disabled={deleting === pl.id}
                className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-surface-1/80 border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 hover:text-red-400 hover:border-red-500/30 text-text-muted transition-all"
              >
                {deleting === pl.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreatePlaylistModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
