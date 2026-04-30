// src/pages/SearchPage.tsx
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Rss, Loader2, Plus, Check } from 'lucide-react';
import { searchApi, podcastsApi } from '@/lib/api';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Episode, Podcast } from '@/types';
import { cn } from '@/lib/utils';
import AddPodcastModal from '@/components/podcasts/AddPodcastModal';

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function PodcastResult({ podcast }: { podcast: Podcast & { subscribed: boolean } }) {
  const qc = useQueryClient();
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(podcast.subscribed);

  const handleSubscribe = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (subscribed) return;
    setSubscribing(true);
    try {
      await podcastsApi.add(podcast.rss_url);
      setSubscribed(true);
      qc.invalidateQueries({ queryKey: ['podcasts'] });
    } catch (err) {
      console.error(err);
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <Link
      to={`/podcasts/${podcast.id}`}
      className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-all group"
    >
      <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-3 flex-shrink-0">
        {podcast.image_url ? (
          <img src={podcast.image_url} alt={podcast.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Rss className="w-5 h-5 text-text-muted" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-body font-medium text-sm text-text-primary truncate">{podcast.title}</p>
        {podcast.author && <p className="text-xs text-text-muted truncate mt-0.5">{podcast.author}</p>}
        <p className="text-xs text-text-muted mt-0.5">{podcast.episode_count} episodes</p>
      </div>
      <button
        onClick={handleSubscribe}
        disabled={subscribed || subscribing}
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex-shrink-0',
          subscribed
            ? 'border-accent/30 text-accent bg-accent/10'
            : 'border-border text-text-secondary hover:border-accent/40 hover:text-accent'
        )}
      >
        {subscribing ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : subscribed ? (
          <><Check className="w-3.5 h-3.5" />Following</>
        ) : (
          <><Plus className="w-3.5 h-3.5" />Follow</>
        )}
      </button>
    </Link>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [showAddPodcast, setShowAddPodcast] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 350);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['search', debouncedQuery],
    queryFn: () => searchApi.search(debouncedQuery).then((r) => r.data),
    enabled: debouncedQuery.trim().length >= 2,
  });

  const podcasts: (Podcast & { subscribed: boolean })[] = data?.podcasts || [];
  const episodes: Episode[] = data?.episodes || [];
  const hasResults = podcasts.length > 0 || episodes.length > 0;
  const searched = debouncedQuery.trim().length >= 2;

  return (
    <div className="px-8 py-8 max-w-3xl animate-fade-in">
      <h1 className="font-display font-700 text-2xl text-text-primary mb-6">Search</h1>

      {/* Search input */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your podcasts and episodes…"
          className="w-full bg-surface-2 border border-border rounded-2xl pl-11 pr-4 py-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
        />
        {isFetching && query.length >= 2 && (
          <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted animate-spin" />
        )}
      </div>

      {/* Empty / initial state */}
      {!searched && (
        <div className="text-center py-16">
          <Search className="w-10 h-10 text-text-muted/30 mx-auto mb-4" />
          <p className="text-text-secondary text-sm mb-1">Search across your subscribed podcasts</p>
          <p className="text-text-muted text-xs">Or <button onClick={() => setShowAddPodcast(true)} className="text-accent hover:underline">add a podcast by RSS URL</button></p>
        </div>
      )}

      {/* No results */}
      {searched && !isLoading && !hasResults && (
        <div className="text-center py-16">
          <p className="text-text-secondary text-sm mb-1">No results for "<span className="text-text-primary">{debouncedQuery}</span>"</p>
          <p className="text-text-muted text-xs mt-3">
            Try a different search, or{' '}
            <button onClick={() => setShowAddPodcast(true)} className="text-accent hover:underline">add a podcast by RSS URL</button>
          </p>
        </div>
      )}

      {/* Results */}
      {hasResults && (
        <div className="space-y-8 animate-fade-in">
          {/* Podcasts */}
          {podcasts.length > 0 && (
            <section>
              <h2 className="font-display font-600 text-base text-text-primary mb-2">Podcasts</h2>
              <div className="space-y-0.5">
                {podcasts.map((p) => <PodcastResult key={p.id} podcast={p} />)}
              </div>
            </section>
          )}

          {/* Episodes */}
          {episodes.length > 0 && (
            <section>
              <h2 className="font-display font-600 text-base text-text-primary mb-2">Episodes</h2>
              <div className="space-y-0.5">
                {episodes.map((ep) => (
                  <EpisodeCard key={ep.id} episode={ep} queue={episodes} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <AddPodcastModal open={showAddPodcast} onClose={() => setShowAddPodcast(false)} />
    </div>
  );
}
