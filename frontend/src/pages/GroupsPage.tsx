// src/pages/GroupsPage.tsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, Loader2, Trash2, Radio } from 'lucide-react';
import { groupsApi } from '@/lib/api';
import { Group } from '@/types';

function CreateGroupModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      await groupsApi.create({ name: name.trim(), description: description.trim() || undefined });
      qc.invalidateQueries({ queryKey: ['groups'] });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create group.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-2 border border-border rounded-2xl shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-display font-600 text-text-primary">New Group</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors text-xl leading-none">×</button>
        </div>
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-1.5">Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tech Podcasts"
              className="w-full bg-surface-3 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-1.5">Description <span className="normal-case text-text-muted/60">(optional)</span></label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this group about?"
              rows={3}
              className="w-full bg-surface-3 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all resize-none"
            />
          </div>
          {error && <p className="text-sm text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>}
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Creating…</> : 'Create Group'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function GroupsPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['groups'],
    queryFn: () => groupsApi.list().then((r) => r.data.groups),
  });

  const groups: Group[] = data || [];

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeleting(id);
    try {
      await groupsApi.delete(id);
      qc.invalidateQueries({ queryKey: ['groups'] });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="px-8 py-8 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-700 text-2xl text-text-primary">Groups</h1>
          <p className="text-text-muted text-sm mt-1">{groups.length} group{groups.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim transition-all"
        >
          <Plus className="w-4 h-4" />
          New Group
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-5 h-5 text-accent animate-spin" />
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
            <Layers className="w-6 h-6 text-accent" />
          </div>
          <h2 className="font-display font-600 text-lg text-text-primary mb-2">No groups yet</h2>
          <p className="text-text-secondary text-sm max-w-xs mb-6">
            Create a group to build a custom feed from specific podcasts.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim transition-all"
          >
            Create your first group
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((group) => (
            <div key={group.id} className="group relative">
              <Link
                to={`/groups/${group.id}`}
                className="block p-5 bg-surface-2 border border-border rounded-2xl hover:border-white/15 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0">
                    <Layers className="w-5 h-5 text-accent" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-body font-medium text-text-primary truncate">{group.name}</p>
                    {group.description && (
                      <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{group.description}</p>
                    )}
                    <div className="flex items-center gap-1.5 mt-2">
                      <Radio className="w-3 h-3 text-text-muted" />
                      <p className="text-xs text-text-muted">
                        {group.podcast_count} podcast{Number(group.podcast_count) !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
              <button
                onClick={() => handleDelete(group.id, group.name)}
                disabled={deleting === group.id}
                className="absolute top-3 right-3 w-7 h-7 rounded-lg bg-surface-1/80 border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 hover:text-red-400 hover:border-red-500/30 text-text-muted transition-all"
              >
                {deleting === group.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
