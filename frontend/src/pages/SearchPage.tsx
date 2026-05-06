// src/pages/SearchPage.tsx
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Rss, Loader2, Plus, Check, Globe } from 'lucide-react';
import { searchApi, podcastsApi } from '@/lib/api';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Episode, Podcast } from '@/types';
import { cn } from '@/lib/utils';

interface ItunesResult {
  collectionId: number;
  collectionName: string;
  artistName: string;
  artworkUrl100: string;
  feedUrl: string;
  primaryGenreName: string;
  trackCount: number;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// Result card for podcasts already in the user's library
function LibraryPodcastResult({ podcast }: { podcast: Podcast & { subscribed: boolean } }) {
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
      <span className="text-xs text-accent/70 border border-accent/20 px-2 py-1 rounded-lg flex-shrink-0">
        In library
      </span>
    </Link>
  );
}

// Result card for iTunes results not yet in library
function ItunesPodcastResult({
  result,
  onAdd,
  isAdding,
  isAdded,
}: {
  result: ItunesResult;
  onAdd: (result: ItunesResult) => void;
  isAdding: boolean;
  isAdded: boolean;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-all">
      <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-3 flex-shrink-0">
        <img src={result.artworkUrl100} alt={result.collectionName} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-body font-medium text-sm text-text-primary truncate">{result.collectionName}</p>
        <p className="text-xs text-text-muted truncate mt-0.5">{result.artistName}</p>
        {result.primaryGenreName && (
          <p className="text-xs text-text-muted/50 mt-0.5">{result.primaryGenreName}</p>
        )}
      </div>
      <button
        onClick={() => onAdd(result)}
        disabled={isAdded || isAdding}
        className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex-shrink-0',
          isAdded
            ? 'border-accent/30 text-accent bg-accent/10'
            : 'border-border text-text-secondary hover:border-accent/40 hover:text-accent'
        )}
      >
        {isAdding ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isAdded ? (
          <><Check className="w-3.5 h-3.5" />Added</>
        ) : (
          <><Plus className="w-3.5 h-3.5" />Add</>
        )}
      </button>
    </div>
  );
}

export default function SearchPage() {
  const qc = useQueryClient();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 350);

  // iTunes state
  const [itunesResults, setItunesResults] = useState<ItunesResult[]>([]);
  const [itunesLoading, setItunesLoading] = useState(false);
  const [itunesError, setItunesError] = useState('');
  const [subscribingId, setSubscribingId] = useState<number | null>(null);
  const [subscribedIds, setSubscribedIds] = useState<Set<number>>(new Set());

  useEffect(() => { inputRef.current?.focus(); }, []);

  // Local library search
  const { data, isFetching } = useQuery({
    queryKey: ['search', debouncedQuery],
    queryFn: () => searchApi.search(debouncedQuery).then((r) => r.data),
    enabled: debouncedQuery.trim().length >= 2,
  });

  // iTunes search — runs in parallel with library search
  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setItunesResults([]);
      return;
    }
    const fetch_ = async () => {
      setItunesLoading(true);
      setItunesError('');
      try {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(debouncedQuery)}&media=podcast&limit=8&entity=podcast`
        );
        const json = await res.json();
        setItunesResults((json.results || []).filter((r: ItunesResult) => r.feedUrl));
      } catch {
        setItunesError('Could not reach iTunes.');
      } finally {
        setItunesLoading(false);
      }
    };
    fetch_();
  }, [debouncedQuery]);

  const handleAddItunes = async (result: ItunesResult) => {
    if (subscribedIds.has(result.collectionId)) return;
    setSubscribingId(result.collectionId);
    try {
      await podcastsApi.add(result.feedUrl);
      qc.invalidateQueries({ queryKey: ['podcasts'] });
      qc.invalidateQueries({ queryKey: ['search', debouncedQuery] });
      setSubscribedIds((prev) => new Set(prev).add(result.collectionId));
    } catch (err) {
      console.error(err);
    } finally {
      setSubscribingId(null);
    }
  };

  const libraryPodcasts: (Podcast & { subscribed: boolean })[] = data?.podcasts || [];
  const episodes: Episode[] = data?.episodes || [];

  // Filter iTunes results to exclude podcasts already shown in library results
  const libraryTitles = new Set(libraryPodcasts.map((p) => p.title.toLowerCase()));
  const newItunesResults = itunesResults.filter(
    (r) => !libraryTitles.has(r.collectionName.toLowerCase())
  );

  const searched = debouncedQuery.trim().length >= 2;
  const hasLibraryResults = libraryPodcasts.length > 0 || episodes.length > 0;
  const isLoading = isFetching || itunesLoading;

  return (
    <div className="px-8 py-8 max-w-3xl mx-auto animate-fade-in">
      <h1 className="font-display font-700 text-2xl text-text-primary mb-6">Search</h1>

      {/* Search input */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search podcasts and episodes…"
          className="w-full bg-surface-2 border border-border rounded-2xl pl-11 pr-4 py-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
        />
        {isLoading && searched && (
          <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted animate-spin" />
        )}
      </div>

      {/* Initial empty state */}
      {!searched && (
        <div className="text-center py-16">
          <Search className="w-10 h-10 text-text-muted/30 mx-auto mb-4" />
          <p className="text-text-secondary text-sm">Search your library and discover new podcasts</p>
        </div>
      )}

      {/* Results */}
      {searched && (
        <div className="space-y-8 animate-fade-in">

          {/* Library podcasts */}
          {libraryPodcasts.length > 0 && (
            <section>
              <h2 className="font-display font-600 text-base text-text-primary mb-2">Your Library</h2>
              <div className="space-y-0.5">
                {libraryPodcasts.map((p) => <LibraryPodcastResult key={p.id} podcast={p} />)}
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

          {/* iTunes results */}
          {(newItunesResults.length > 0 || itunesLoading) && (
            <section>
              <div className="flex items-center gap-2 mb-2">
                <h2 className="font-display font-600 text-base text-text-primary">Discover on iTunes</h2>
                <Globe className="w-3.5 h-3.5 text-text-muted" />
              </div>
              {itunesError && (
                <p className="text-xs text-red-400 mb-2">{itunesError}</p>
              )}
              <div className="space-y-0.5">
                {newItunesResults.map((result) => (
                  <ItunesPodcastResult
                    key={result.collectionId}
                    result={result}
                    onAdd={handleAddItunes}
                    isAdding={subscribingId === result.collectionId}
                    isAdded={subscribedIds.has(result.collectionId)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* No results at all */}
          {!isLoading && !hasLibraryResults && newItunesResults.length === 0 && (
            <div className="text-center py-16">
              <p className="text-text-secondary text-sm">
                No results for "<span className="text-text-primary">{debouncedQuery}</span>"
              </p>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
