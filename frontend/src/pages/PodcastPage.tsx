// src/pages/PodcastPage.tsx
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Play, Rss, Globe, RefreshCw, Trash2, Loader2,
  ChevronDown, ChevronUp, Check, Layers, Plus,
} from 'lucide-react';
import { podcastsApi, groupsApi } from '@/lib/api';
import { usePlayerStore } from '@/store/playerStore';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Episode } from '@/types';
import { formatRelativeDate, stripHtml, cn } from '@/lib/utils';

export default function PodcastPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { play } = usePlayerStore();

  const [descExpanded, setDescExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [unsubscribing, setUnsubscribing] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  const [showGroupMenu, setShowGroupMenu] = useState(false);
  const [addingToGroup, setAddingToGroup] = useState<string | null>(null);
  const [addedToGroups, setAddedToGroups] = useState<Set<string>>(new Set());

  const { data: groupsData } = useQuery({
    queryKey: ['groups'],
    queryFn: () => groupsApi.list().then((r) => r.data.groups),
  });

  const { data: podcastGroupsData } = useQuery({
    queryKey: ['podcast-groups', id],
    queryFn: () => groupsApi.forPodcast(id!).then((r) => r.data.groups),
    enabled: !!id,
  });

  const handleAddToGroup = async (groupId: string) => {
    setAddingToGroup(groupId);
    try {
      await groupsApi.addPodcast(groupId, id!);
      setAddedToGroups((prev) => new Set(prev).add(groupId));
      qc.invalidateQueries({ queryKey: ['podcast-groups', id] });
      qc.invalidateQueries({ queryKey: ['groups'] });
    } catch (err) {
      console.error(err);
    } finally {
      setAddingToGroup(null);
    }
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ['podcast', id],
    queryFn: () => podcastsApi.get(id!).then((r) => r.data),
    enabled: !!id,
  });

  const podcast = data?.podcast;
  const episodes: Episode[] = data?.episodes || [];

  const handlePlayAll = () => {
    if (episodes.length > 0) play(episodes[0], episodes);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await podcastsApi.refresh(id!);
      await qc.invalidateQueries({ queryKey: ['podcast', id] });
      setRefreshed(true);
      setTimeout(() => setRefreshed(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!confirm('Unsubscribe from this podcast?')) return;
    setUnsubscribing(true);
    try {
      await podcastsApi.remove(id!);
      qc.invalidateQueries({ queryKey: ['podcasts'] });
      navigate('/');
    } catch (e) {
      setUnsubscribing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-5 h-5 text-accent animate-spin" />
      </div>
    );
  }

  if (error || !podcast) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-text-muted">Podcast not found.</p>
        <button onClick={() => navigate('/')} className="text-sm text-accent hover:underline">
          Go home
        </button>
      </div>
    );
  }

  const description = stripHtml(podcast.description);
  const descPreview = description.slice(0, 220);
  const isLong = description.length > 220;

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <div className="relative">
        {/* Blurred bg from cover art */}
        {podcast.image_url && (
          <div
            className="absolute inset-0 opacity-20 blur-3xl scale-110"
            style={{
              backgroundImage: `url(${podcast.image_url})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        )}
        <div className="relative px-8 pt-10 pb-8">
          <div className="max-w-4xl mx-auto px-8 flex gap-6 items-end">
          {/* Cover */}
          <div className="w-40 h-40 rounded-2xl overflow-hidden flex-shrink-0 shadow-2xl bg-surface-3">
            {podcast.image_url ? (
              <img src={podcast.image_url} alt={podcast.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Rss className="w-12 h-12 text-text-muted" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 pb-1">
            {podcast.category && (
              <p className="text-xs font-mono text-accent/80 uppercase tracking-widest mb-2">
                {podcast.category}
              </p>
            )}
            <h1 className="font-display font-700 text-3xl text-text-primary leading-tight mb-1 line-clamp-2">
              {podcast.title}
            </h1>
            {podcast.author && (
              <p className="text-text-secondary text-sm mb-4">{podcast.author}</p>
            )}

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={handlePlayAll}
                disabled={episodes.length === 0}
                className="flex items-center gap-2 px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-full hover:bg-accent-dim active:scale-[0.97] disabled:opacity-40 transition-all"
              >
                <Play className="w-4 h-4 fill-black" />
                Play all
              </button>

              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border transition-all',
                  refreshed
                    ? 'border-accent/40 text-accent'
                    : 'border-border text-text-secondary hover:border-white/20 hover:text-text-primary'
                )}
              >
                {refreshing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : refreshed ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                {refreshed ? 'Refreshed' : 'Refresh'}
              </button>

              {podcast.website_url && (
                <a
                  href={podcast.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-secondary hover:border-white/20 hover:text-text-primary transition-all"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Website
                </a>
              )}

              {/* Add to group */}
              <div className="relative">
                <button
                  onClick={() => setShowGroupMenu(!showGroupMenu)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-secondary hover:border-white/20 hover:text-text-primary transition-all"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Add to group
                </button>

                {showGroupMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowGroupMenu(false)} />
                    <div className="absolute left-0 top-11 z-20 bg-surface-3 border border-border rounded-xl shadow-2xl py-1 w-52 animate-fade-in">
                      <p className="px-3 py-1.5 text-xs text-text-muted font-mono uppercase tracking-wider">
                        Add to group
                      </p>
                      {groupsData?.length === 0 && (
                        <p className="px-3 py-2 text-sm text-text-muted">No groups yet. Create one first.</p>
                      )}
                      {groupsData?.map((g: any) => {
                        const alreadyIn = addedToGroups.has(g.id) ||
                          podcastGroupsData?.some((pg: any) => pg.id === g.id);
                        return (
                          <button
                            key={g.id}
                            onClick={() => !alreadyIn && handleAddToGroup(g.id)}
                            disabled={alreadyIn || addingToGroup === g.id}
                            className={cn(
                              'w-full text-left px-3 py-2 text-sm transition-colors flex items-center gap-2',
                              alreadyIn
                                ? 'text-accent/70 cursor-default'
                                : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                            )}
                          >
                            {addingToGroup === g.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                            ) : alreadyIn ? (
                              <Check className="w-3.5 h-3.5 flex-shrink-0" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
                            )}
                            {g.name}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={handleUnsubscribe}
                disabled={unsubscribing}
                className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-full border border-border text-text-muted hover:border-red-500/30 hover:text-red-400 transition-all"
              >
                {unsubscribing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Unsubscribe
              </button>
            </div>
          </div>
          </div>{/* end max-w-4xl */}
        </div>
      </div>

      <div className="px-8 pb-10 max-w-4xl mx-auto">
        {/* Meta row */}
        <div className="flex items-center gap-4 text-xs text-text-muted font-mono mb-5 py-4 border-y border-border">
          <span>{episodes.length} episodes</span>
          {podcast.language && <><span>·</span><span>{podcast.language.toUpperCase()}</span></>}
          {podcast.last_fetched_at && (
            <><span>·</span><span>Updated {formatRelativeDate(podcast.last_fetched_at)}</span></>
          )}
        </div>

        {/* Description */}
        {description && (
          <div className="mb-8">
            <p className="text-sm text-text-secondary leading-relaxed">
              {descExpanded || !isLong ? description : descPreview + '…'}
            </p>
            {isLong && (
              <button
                onClick={() => setDescExpanded(!descExpanded)}
                className="mt-2 flex items-center gap-1 text-xs text-text-muted hover:text-accent transition-colors"
              >
                {descExpanded ? (
                  <><ChevronUp className="w-3.5 h-3.5" /> Show less</>
                ) : (
                  <><ChevronDown className="w-3.5 h-3.5" /> Show more</>
                )}
              </button>
            )}
          </div>
        )}

        {/* Episodes */}
        <h2 className="font-display font-600 text-lg text-text-primary mb-3">Episodes</h2>
        {episodes.length === 0 ? (
          <p className="text-text-muted text-sm py-8 text-center">No episodes found.</p>
        ) : (
          <div className="space-y-0.5">
            {episodes.map((ep) => (
              <EpisodeCard
                key={ep.id}
                episode={ep}
                queue={episodes}
                showPodcast={false}
                podcastTitle={podcast.title}
                podcastImageUrl={podcast.image_url}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
