// src/pages/FeedPage.tsx
import { useInfiniteQuery } from '@tanstack/react-query';
import { episodesApi } from '@/lib/api';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Loader2 } from 'lucide-react';
import { Episode } from '@/types';
import { useEffect, useRef } from 'react';

export default function FeedPage() {
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['feed-infinite'],
    queryFn: ({ pageParam = 1 }) => episodesApi.feed(pageParam, 30).then((r) => r.data),
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((acc, p) => acc + p.episodes.length, 0);
      return loaded < lastPage.total ? pages.length + 1 : undefined;
    },
    initialPageParam: 1,
  });

  // Intersection observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allEpisodes = data?.pages.flatMap((p) => p.episodes) || [];

  return (
    <div className="px-8 py-8 max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display font-700 text-2xl text-text-primary">Your Feed</h1>
        {data?.pages[0] && (
          <p className="text-text-muted text-sm mt-1">{data.pages[0].total} episodes</p>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-5 h-5 text-accent animate-spin" />
        </div>
      ) : allEpisodes.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-text-muted">No episodes yet. Add some podcasts to get started.</p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {allEpisodes.map((ep: Episode) => (
            <EpisodeCard key={ep.id} episode={ep} queue={allEpisodes} />
          ))}
          <div ref={loadMoreRef} className="py-4 flex items-center justify-center">
            {isFetchingNextPage && <Loader2 className="w-4 h-4 text-accent animate-spin" />}
          </div>
        </div>
      )}
    </div>
  );
}
