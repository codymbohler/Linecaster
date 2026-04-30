// src/components/podcasts/AddPodcastModal.tsx
import { useState } from 'react';
import { X, Rss, Loader2 } from 'lucide-react';
import { podcastsApi } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';

interface Props {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED_FEEDS = [
  { name: 'Lex Fridman Podcast', url: 'https://lexfridman.com/feed/podcast/' },
  { name: 'The Daily (NYT)', url: 'https://feeds.simplecast.com/54nAGcIl' },
  { name: 'Planet Money', url: 'https://feeds.npr.org/510289/podcast.xml' },
  { name: 'How I Built This', url: 'https://feeds.npr.org/510313/podcast.xml' },
];

export default function AddPodcastModal({ open, onClose }: Props) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const qc = useQueryClient();

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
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

  const handleSuggestion = (feedUrl: string) => {
    setUrl(feedUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-2 border border-border rounded-2xl shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <Rss className="w-4 h-4 text-accent" />
            <h2 className="font-display font-600 text-text-primary">Add Podcast</h2>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-white/8 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-2">
                RSS Feed URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/feed.xml"
                className="w-full bg-surface-3 border border-border rounded-xl px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
                autoFocus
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
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adding podcast…
                </>
              ) : (
                'Add Podcast'
              )}
            </button>
          </form>

          <div className="mt-5">
            <p className="text-xs font-mono text-text-muted uppercase tracking-wider mb-3">
              Try these
            </p>
            <div className="space-y-1.5">
              {SUGGESTED_FEEDS.map((feed) => (
                <button
                  key={feed.url}
                  onClick={() => handleSuggestion(feed.url)}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-surface-3 hover:bg-white/8 border border-border hover:border-accent/20 transition-all group"
                >
                  <p className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
                    {feed.name}
                  </p>
                  <p className="text-xs text-text-muted font-mono truncate mt-0.5">{feed.url}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
