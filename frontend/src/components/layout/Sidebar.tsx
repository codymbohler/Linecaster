// src/components/layout/Sidebar.tsx
import { useState, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home, Radio, Bookmark, ListMusic, Search, Plus, ArrowDownAZ, ArrowUpAZ, Clock, Rss, Layers, X,
} from 'lucide-react';
import LinecasterLogo from '@/components/LinecasterLogo';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { playlistsApi, podcastsApi, groupsApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import AddPodcastModal from '../podcasts/AddPodcastModal';

type SortOrder = 'az' | 'za' | 'recent';

const navItems = [
  { to: '/', icon: Home, label: 'Home', exact: true },
  { to: '/feed', icon: Radio, label: 'Feed' },
  { to: '/search', icon: Search, label: 'Search' },
  { to: '/saved', icon: Bookmark, label: 'Saved' },
  { to: '/playlists', icon: ListMusic, label: 'Playlists' },
  { to: '/groups', icon: Layers, label: 'Groups' },
];

export default function Sidebar({ onNavigate, isDrawer, onClose }: { onNavigate?: () => void; isDrawer?: boolean; onClose?: () => void } = {}) {
  const { user } = useAuthStore();
  const [showAddPodcast, setShowAddPodcast] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>('az');

  const { data: podcastsData } = useQuery({
    queryKey: ['podcasts'],
    queryFn: () => podcastsApi.list().then((r) => r.data.podcasts),
  });

  const { data: playlistsData } = useQuery({
    queryKey: ['playlists'],
    queryFn: () => playlistsApi.list().then((r) => r.data.playlists),
  });

  const { data: groupsData } = useQuery({
    queryKey: ['groups'],
    queryFn: () => groupsApi.list().then((r) => r.data.groups),
  });

  const sortedPodcasts = useMemo(() => {
    if (!podcastsData) return [];
    const copy = [...podcastsData];
    if (sortOrder === 'az') return copy.sort((a, b) => a.title.localeCompare(b.title));
    if (sortOrder === 'za') return copy.sort((a, b) => b.title.localeCompare(a.title));
    // 'recent' — already returned newest-first from the API
    return copy;
  }, [podcastsData, sortOrder]);

  const cycleSortOrder = () => {
    setSortOrder((prev) => (prev === 'az' ? 'za' : prev === 'za' ? 'recent' : 'az'));
  };

  const SortIcon = sortOrder === 'az' ? ArrowDownAZ : sortOrder === 'za' ? ArrowUpAZ : Clock;
  const sortLabel = sortOrder === 'az' ? 'A–Z' : sortOrder === 'za' ? 'Z–A' : 'Recent';

  return (
    <>
      <aside className="flex-1 flex flex-col bg-surface-1 border-r border-border min-w-0 overflow-hidden">

        {/* Logo */}
        <div className={`px-6 pt-6 pb-4 flex ${isDrawer ? 'justify-between' : 'justify-center'} items-center`}>
          <div className="flex items-center gap-2.5">
            <LinecasterLogo size={28} className="text-accent" />
            <span className="font-display font-700 text-lg text-text-primary tracking-tight">
              Linecaster
            </span>
          </div>
          {isDrawer && onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/5 rounded-lg transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4 text-text-primary" />
            </button>
          )}
        </div>

        {/* Add Podcast button — above nav */}
        <div className="px-3 mb-2">
          <button
            onClick={() => setShowAddPodcast(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-body font-medium text-text-secondary hover:text-accent hover:bg-accent/8 border border-border hover:border-accent/25 transition-all duration-150"
          >
            <Plus className="w-4 h-4" />
            Add Podcast
          </button>
        </div>

        {/* Main Nav */}
        <nav className="px-3 space-y-0.5">
          {navItems.map(({ to, icon: Icon, label, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-body font-medium transition-all duration-150',
                  isActive
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('w-4 h-4', isActive ? 'text-accent' : '')} strokeWidth={isActive ? 2.5 : 2} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 px-3">
          <div className="h-px bg-border" />
        </div>

        {/* Podcasts list */}
        <div className="mt-4 px-3 flex-1 overflow-y-auto min-h-0 pb-24">
          {/* Section header with sort toggle */}
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-mono font-500 text-text-muted uppercase tracking-widest">
              Podcasts
            </span>
            {(podcastsData?.length ?? 0) > 1 && (
              <button
                onClick={cycleSortOrder}
                title={`Sort: ${sortLabel}`}
                className="flex items-center gap-1 text-text-muted hover:text-accent transition-colors"
              >
                <SortIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-0.5">
            {sortedPodcasts.map((podcast) => (
              <NavLink
                key={podcast.id}
                to={`/podcasts/${podcast.id}`}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all duration-150 group',
                    isActive ? 'bg-white/8 text-text-primary' : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                  )
                }
              >
                <div className="w-7 h-7 rounded flex-shrink-0 overflow-hidden bg-surface-3">
                  {podcast.image_url ? (
                    <img src={podcast.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Rss className="w-3 h-3 text-text-muted" />
                    </div>
                  )}
                </div>
                <span className="text-xs font-body truncate">{podcast.title}</span>
              </NavLink>
            ))}

            {podcastsData?.length === 0 && (
              <p className="px-3 py-2 text-xs text-text-muted">
                No podcasts yet. Use the button above to add one.
              </p>
            )}
          </div>

          {/* Playlists */}
          {playlistsData && playlistsData.length > 0 && (
            <>
              <div className="mt-4 mb-2 flex items-center px-3">
                <span className="text-xs font-mono font-500 text-text-muted uppercase tracking-widest">
                  Playlists
                </span>
              </div>
              <div className="space-y-0.5">
                {playlistsData.map((pl) => (
                  <NavLink
                    key={pl.id}
                    to={`/playlists/${pl.id}`}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150',
                        isActive ? 'bg-white/8 text-text-primary' : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                      )
                    }
                  >
                    <ListMusic className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
                    <span className="truncate">{pl.name}</span>
                  </NavLink>
                ))}
              </div>
            </>
          )}

          {/* Groups */}
          {groupsData && groupsData.length > 0 && (
            <>
              <div className="mt-4 mb-2 flex items-center px-3">
                <span className="text-xs font-mono font-500 text-text-muted uppercase tracking-widest">
                  Groups
                </span>
              </div>
              <div className="space-y-0.5">
                {groupsData.map((g: any) => (
                  <NavLink
                    key={g.id}
                    to={`/groups/${g.id}`}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150',
                        isActive ? 'bg-white/8 text-text-primary' : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                      )
                    }
                  >
                    <Layers className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
                    <span className="truncate">{g.name}</span>
                  </NavLink>
                ))}
              </div>
            </>
          )}
        </div>

      </aside>

      <AddPodcastModal open={showAddPodcast} onClose={() => setShowAddPodcast(false)} />
    </>
  );
}

