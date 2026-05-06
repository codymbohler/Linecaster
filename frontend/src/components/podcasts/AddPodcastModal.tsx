// src/components/podcasts/AddPodcastModal.tsx — iTunes search integrated
import { useState, useEffect } from 'react';
import { X, Rss, Loader2, Search, Plus, Check } from 'lucide-react';
import { podcastsApi } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface ItunesResult {
  collectionId: number;
  collectionName: string;
  artistName: string;
  artworkUrl100: string;
  feedUrl: string;
  primaryGenreName: string;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function AddPodcastModal({ open, onClose }: Props) {
  const qc = useQueryClient();

  const [tab, setTab] = useState<'search' | 'url'>('search');

  // iTunes search state
  const [searchQuery, setSearchQuery] = useState('');
  const [itunesResults, setItunesResults] = useState<ItunesResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 400);

  // URL submit state
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [subscribingId, setSubscribingId] = useState<number | null>(null);
  const [subscribedIds, setSubscribedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!debouncedSearch.trim() || debouncedSearch.trim().length < 2) {
      setItunesResults([]);
      return;
    }
    const fetchItunes = async () => {
      setSearching(true);
      setSearchError('');
      try {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(debouncedSearch)}&media=podcast&limit=12&entity=podcast`
        );
        const data = await res.json();
        setItunesResults((data.results || []).filter((r: ItunesResult) => r.feedUrl));
      } catch {
        setSearchError('Could not reach iTunes. Check your connection.');
      } finally {
        setSearching(false);
      }
    };
    fetchItunes();
  }, [debouncedSearch]);

  if (!open) return null;

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError('');
    try {
      await podcastsApi.add(url.trim());
      qc.invalidateQueries({ queryKey: ['podcasts'] });
      setUrl('');
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add podcast. Check the URL and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribeItunes = async (result: ItunesResult) => {
    if (subscribedIds.has(result.collectionId)) return;
    setSubscribingId(result.collectionId);
    try {
      await podcastsApi.add(result.feedUrl);
      qc.invalidateQueries({ queryKey: ['podcasts'] });
      setSubscribedIds((prev) => new Set(prev).add(result.collectionId));
    } catch (err: any) {
      console.error('Failed to add:', err.response?.data?.error);
    } finally {
      setSubscribingId(null);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setItunesResults([]);
    setUrl('');
    setError('');
    setSearchError('');
    setSubscribedIds(new Set());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative w-full max-w-lg bg-surface-2 border border-border rounded-2xl shadow-2xl animate-slide-up flex flex-col max-h-[85vh]">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <Rss className="w-4 h-4 text-accent" />
            <h2 className="font-display font-600 text-text-primary">Add Podcast</h2>
          </div>
          <button
            onClick={handleClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-white/8 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border flex-shrink-0">
          <button
            onClick={() => setTab('search')}
            className={cn(
              'flex-1 py-3 text-sm font-body font-medium transition-colors',
              tab === 'search'
                ? 'text-accent border-b-2 border-accent'
                : 'text-text-muted hover:text-text-secondary'
            )}
          >
            Search by name
          </button>
          <button
            onClick={() => setTab('url')}
            className={cn(
              'flex-1 py-3 text-sm font-body font-medium transition-colors',
              tab === 'url'
                ? 'text-accent border-b-2 border-accent'
                : 'text-text-muted hover:text-text-secondary'
            )}
          >
            Add by RSS URL
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">

          {/* Search tab */}
          {tab === 'search' && (
            <div className="p-5 space-y-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search podcasts on iTunes…"
                  autoFocus
                  className="w-full bg-surface-3 border border-border rounded-xl pl-10 pr-10 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
                />
                {searching && (
                  <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted animate-spin" />
                )}
              </div>

              {searchError && (
                <p className="text-sm text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{searchError}</p>
              )}

              {itunesResults.length > 0 && (
                <div className="space-y-1">
                  {itunesResults.map((result) => {
                    const isSubscribed = subscribedIds.has(result.collectionId);
                    const isSubscribing = subscribingId === result.collectionId;
                    return (
                      <div
                        key={result.collectionId}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-all"
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-3 flex-shrink-0">
                          <img src={result.artworkUrl100} alt={result.collectionName} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-body font-medium text-text-primary truncate">{result.collectionName}</p>
                          <p className="text-xs text-text-muted truncate mt-0.5">{result.artistName}</p>
                          {result.primaryGenreName && (
                            <p className="text-xs text-text-muted/50 mt-0.5">{result.primaryGenreName}</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleSubscribeItunes(result)}
                          disabled={isSubscribed || isSubscribing}
                          className={cn(
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex-shrink-0',
                            isSubscribed
                              ? 'border-accent/30 text-accent bg-accent/10'
                              : 'border-border text-text-secondary hover:border-accent/40 hover:text-accent'
                          )}
                        >
                          {isSubscribing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSubscribed ? (
                            <><Check className="w-3.5 h-3.5" />Added</>
                          ) : (
                            <><Plus className="w-3.5 h-3.5" />Add</>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {!searching && searchQuery.trim().length >= 2 && itunesResults.length === 0 && !searchError && (
                <div className="text-center py-8">
                  <p className="text-sm text-text-muted">No podcasts found for "{searchQuery}"</p>
                  <button onClick={() => setTab('url')} className="text-xs text-accent hover:underline mt-2 block mx-auto">
                    Try adding by RSS URL instead
                  </button>
                </div>
              )}

              {searchQuery.trim().length < 2 && (
                <div className="text-center py-8">
                  <Search className="w-8 h-8 text-text-muted/20 mx-auto mb-3" />
                  <p className="text-sm text-text-muted">Type a podcast name to search iTunes</p>
                </div>
              )}
            </div>
          )}

          {/* URL tab */}
          {tab === 'url' && (
            <div className="p-5">
              <form onSubmit={handleUrlSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-2">
                    RSS Feed URL
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com/feed.xml"
                    autoFocus
                    className="w-full bg-surface-3 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
                  />
                </div>
                {error && (
                  <p className="text-sm text-red-400 bg-red-400/10 px-3 py-2 rounded-lg">{error}</p>
                )}
                <button
                  type="submit"
                  disabled={loading || !url.trim()}
                  className="w-full py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" />Adding podcast…</>
                  ) : (
                    'Add Podcast'
                  )}
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
