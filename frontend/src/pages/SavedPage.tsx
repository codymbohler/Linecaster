// src/pages/SavedPage.tsx
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Loader2 } from 'lucide-react';
import { episodesApi } from '@/lib/api';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Episode } from '@/types';

export default function SavedPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['saved'],
    queryFn: () => episodesApi.saved().then((r) => r.data.episodes),
  });

  const episodes: Episode[] = data || [];

  return (
    <div className="px-8 py-8 max-w-3xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display font-700 text-2xl text-text-primary">Saved Episodes</h1>
        {!isLoading && (
          <p className="text-text-muted text-sm mt-1">
            {episodes.length} saved episode{episodes.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-5 h-5 text-accent animate-spin" />
        </div>
      ) : episodes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
            <Bookmark className="w-6 h-6 text-accent" />
          </div>
          <h2 className="font-display font-600 text-lg text-text-primary mb-2">No saved episodes</h2>
          <p className="text-text-secondary text-sm max-w-xs">
            Tap the bookmark icon on any episode to save it here for later.
          </p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {episodes.map((ep) => (
            <EpisodeCard key={ep.id} episode={ep} queue={episodes} />
          ))}
        </div>
      )}
    </div>
  );
}
