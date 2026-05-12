// src/pages/GroupPage.tsx
import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Play, Pencil, Trash2, Loader2, Check, X, Rss } from 'lucide-react';
import { groupsApi } from '@/lib/api';
import { usePlayerStore } from '@/store/playerStore';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Episode, Podcast } from '@/types';
import { cn } from '@/lib/utils';

export default function GroupPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { play } = usePlayerStore();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingPodcast, setRemovingPodcast] = useState<string | null>(null);

  const { data: groupData, isLoading: groupLoading } = useQuery({
    queryKey: ['group', id],
    queryFn: () => groupsApi.get(id!).then((r) => r.data),
    enabled: !!id,
  });

  const { data: feedData, isLoading: feedLoading } = useQuery({
    queryKey: ['group-feed', id],
    queryFn: () => groupsApi.feed(id!).then((r) => r.data),
    enabled: !!id,
  });

  const group = groupData?.group;
  const podcasts: Podcast[] = groupData?.podcasts || [];
  const episodes: Episode[] = feedData?.episodes || [];

  const startEdit = () => {
    setEditName(group?.name || '');
    setEditing(true);
  };

  const handleSave = async () => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await groupsApi.update(id!, { name: editName.trim() });
      qc.invalidateQueries({ queryKey: ['group', id] });
      qc.invalidateQueries({ queryKey: ['groups'] });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${group?.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await groupsApi.delete(id!);
      qc.invalidateQueries({ queryKey: ['groups'] });
      navigate('/groups');
    } finally {
      setDeleting(false);
    }
  };

  const handleRemovePodcast = async (podcastId: string) => {
    setRemovingPodcast(podcastId);
    try {
      await groupsApi.removePodcast(id!, podcastId);
      qc.invalidateQueries({ queryKey: ['group', id] });
      qc.invalidateQueries({ queryKey: ['group-feed', id] });
      qc.invalidateQueries({ queryKey: ['groups'] });
    } finally {
      setRemovingPodcast(null);
    }
  };

  if (groupLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-5 h-5 text-accent animate-spin" />
    </div>
  );

  if (!group) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <p className="text-text-muted">Group not found.</p>
      <button onClick={() => navigate('/groups')} className="text-sm text-accent hover:underline">Back to groups</button>
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="px-8 pt-10 pb-8 border-b border-border">
        <div className="max-w-4xl mx-auto flex gap-6 items-end">
          <div className="w-24 h-24 rounded-2xl bg-accent/10 flex items-center justify-center flex-shrink-0 border border-accent/20">
            <Layers className="w-10 h-10 text-accent" />
          </div>
          <div className="flex-1 min-w-0 pb-1">
            <p className="text-xs font-mono text-text-muted uppercase tracking-widest mb-2">Group</p>

            {editing ? (
              <div className="space-y-2 mb-4">
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-surface-3 border border-border rounded-xl px-3 py-2 text-2xl font-display font-600 text-text-primary focus:border-accent/40 transition-all"
                />
                <div className="flex gap-2">
                  <button onClick={handleSave} disabled={saving || !editName.trim()} className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-black text-xs font-600 rounded-lg disabled:opacity-50">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                  </button>
                  <button onClick={() => setEditing(false)} className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-text-muted text-xs rounded-lg hover:text-text-primary">
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <h1 className="font-display font-700 text-3xl text-text-primary leading-tight mb-4">{group.name}</h1>
            )}

            {!editing && (
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => episodes.length > 0 && play(episodes[0], episodes)}
                  disabled={episodes.length === 0}
                  className="flex items-center gap-2 px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-full hover:bg-accent-dim active:scale-[0.97] disabled:opacity-40 transition-all"
                >
                  <Play className="w-4 h-4 fill-black" style={{ fill: 'white', color: 'white' }} /> Play all
                </button>
                <button onClick={startEdit} className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-secondary hover:border-white/20 hover:text-text-primary transition-all">
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button onClick={handleDelete} disabled={deleting} className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-muted hover:border-red-500/30 hover:text-red-400 transition-all">
                  {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-8 pb-10 max-w-4xl mx-auto">
        {/* Stats */}
        <div className="flex items-center gap-4 text-xs text-text-muted font-mono py-4 border-b border-border mb-6">
          <span>{podcasts.length} podcast{podcasts.length !== 1 ? 's' : ''}</span>
          <span>·</span>
          <span>{feedData?.total ?? 0} episodes</span>
        </div>

        {/* Podcasts in this group */}
        {podcasts.length > 0 && (
          <div className="mb-8">
            <h2 className="font-display font-600 text-base text-text-primary mb-3">Podcasts in this group</h2>
            <div className="flex flex-wrap gap-2">
              {podcasts.map((p) => (
                <div key={p.id} className="flex items-center gap-2 pl-1 pr-2 py-1 bg-surface-2 border border-border rounded-full group/pod">
                  <div className="w-6 h-6 rounded-full overflow-hidden bg-surface-3 flex-shrink-0">
                    {p.image_url
                      ? <img src={p.image_url} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center"><Rss className="w-3 h-3 text-text-muted" /></div>
                    }
                  </div>
                  <Link to={`/podcasts/${p.id}`} className="text-xs text-text-secondary hover:text-text-primary transition-colors">
                    {p.title}
                  </Link>
                  <button
                    onClick={() => handleRemovePodcast(p.id)}
                    disabled={removingPodcast === p.id}
                    className="w-4 h-4 flex items-center justify-center text-text-muted hover:text-red-400 transition-colors ml-0.5"
                    title="Remove from group"
                  >
                    {removingPodcast === p.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Episode feed */}
        <h2 className="font-display font-600 text-base text-text-primary mb-3">
          {episodes.length > 0 ? 'Latest Episodes' : 'No episodes yet'}
        </h2>
        {feedLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-5 h-5 text-accent animate-spin" />
          </div>
        ) : episodes.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-text-muted text-sm">Add podcasts to this group to see their episodes here.</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {episodes.map((ep) => (
              <EpisodeCard key={ep.id} episode={ep} queue={episodes} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
