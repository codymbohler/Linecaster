// src/pages/HomePage.tsx
import { useQuery } from '@tanstack/react-query';
import { episodesApi, podcastsApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import EpisodeCard from '@/components/episodes/EpisodeCard';
import { Link } from 'react-router-dom';
import { Rss, Radio } from 'lucide-react';
import { Episode } from '@/types';
import AddPodcastModal from '@/components/podcasts/AddPodcastModal';
import { useState } from 'react';

export default function HomePage() {
  const { user } = useAuthStore();
  const [showAddPodcast, setShowAddPodcast] = useState(false);

  const { data: podcastsData } = useQuery({
    queryKey: ['podcasts'],
    queryFn: () => podcastsApi.list().then((r) => r.data.podcasts),
  });

  const { data: inProgressData } = useQuery({
    queryKey: ['in-progress'],
    queryFn: () => episodesApi.inProgress().then((r) => r.data.episodes),
  });

  const { data: feedData } = useQuery({
    queryKey: ['feed', 1],
    queryFn: () => episodesApi.feed(1, 10).then((r) => r.data),
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const hasContent = (podcastsData?.length || 0) > 0;

  return (
    <div className="px-8 py-8 max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display font-700 text-3xl text-text-primary">
          {greeting}, {user?.username}
        </h1>
        <p className="text-text-secondary mt-1">
          {hasContent
            ? `${podcastsData?.length} podcasts in your library`
            : 'Start building your podcast library'}
        </p>
      </div>

      {!hasContent ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-5">
            <Rss className="w-7 h-7 text-accent" />
          </div>
          <h2 className="font-display font-600 text-xl text-text-primary mb-2">
            Add your first podcast
          </h2>
          <p className="text-text-secondary text-sm max-w-sm mb-6">
            Search for a podcast to start listening.<br />
            You can also paste any RSS feed URL. Your feed will auto-update every 15 minutes.
          </p>
          <button
            onClick={() => setShowAddPodcast(true)}
            className="px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim transition-all"
          >
            Add Podcast
          </button>
          <AddPodcastModal open={showAddPodcast} onClose={() => setShowAddPodcast(false)} />
        </div>
      ) : (
        <div className="space-y-10">
          {/* Continue Listening */}
          {inProgressData && inProgressData.length > 0 && (
            <section>
              <h2 className="font-display font-600 text-lg text-text-primary mb-4">
                Continue Listening
              </h2>
              <div className="grid grid-cols-1 gap-1">
                {inProgressData.slice(0, 3).map((ep: Episode) => (
                  <EpisodeCard key={ep.id} episode={ep} queue={inProgressData} />
                ))}
              </div>
            </section>
          )}

          {/* Podcast grid */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-600 text-lg text-text-primary">Your Podcasts</h2>
              <Link to="/feed" className="text-sm text-text-muted hover:text-accent transition-colors">
                See all →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {podcastsData?.slice(0, 20).map((podcast) => (
                <Link
                  key={podcast.id}
                  to={`/podcasts/${podcast.id}`}
                  className="group"
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-surface-3 mb-2 group-hover:shadow-lg group-hover:shadow-black/40 transition-all duration-200">
                    {podcast.image_url ? (
                      <img
                        src={podcast.image_url}
                        alt={podcast.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Rss className="w-8 h-8 text-text-muted" />
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-body font-medium text-text-secondary group-hover:text-text-primary transition-colors truncate">
                    {podcast.title}
                  </p>
                  <p className="text-xs text-text-muted">{podcast.episode_count} episodes</p>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent feed */}
          {feedData?.episodes && feedData.episodes.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-600 text-lg text-text-primary">Latest Episodes</h2>
                <Link to="/feed" className="text-sm text-text-muted hover:text-accent transition-colors">
                  Full feed →
                </Link>
              </div>
              <div className="space-y-0.5">
                {feedData.episodes.slice(0, 8).map((ep: Episode) => (
                  <EpisodeCard key={ep.id} episode={ep} queue={feedData.episodes} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
