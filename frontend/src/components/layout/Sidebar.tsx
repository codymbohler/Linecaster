// src/components/layout/Sidebar.tsx
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home, Radio, Bookmark, ListMusic, Search, User, LogOut, Plus, Rss
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { playlistsApi, podcastsApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import AddPodcastModal from '../podcasts/AddPodcastModal';
import { useState } from 'react';

const navItems = [
  { to: '/', icon: Home, label: 'Home', exact: true },
  { to: '/feed', icon: Radio, label: 'Feed' },
  { to: '/search', icon: Search, label: 'Search' },
  { to: '/saved', icon: Bookmark, label: 'Saved' },
  { to: '/playlists', icon: ListMusic, label: 'Playlists' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [showAddPodcast, setShowAddPodcast] = useState(false);

  const { data: podcastsData } = useQuery({
    queryKey: ['podcasts'],
    queryFn: () => podcastsApi.list().then((r) => r.data.podcasts),
  });

  const { data: playlistsData } = useQuery({
    queryKey: ['playlists'],
    queryFn: () => playlistsApi.list().then((r) => r.data.playlists),
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <aside className="w-60 flex-shrink-0 flex flex-col bg-surface-1 border-r border-border">
        {/* Logo */}
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <Rss className="w-3.5 h-3.5 text-black" strokeWidth={2.5} />
            </div>
            <span className="font-display font-700 text-lg text-text-primary tracking-tight">
              Linecaster
            </span>
          </div>
        </div>

        {/* Main Nav */}
        <nav className="px-3 space-y-0.5">
          {navItems.map(({ to, icon: Icon, label, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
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

        {/* Podcasts */}
        <div className="mt-4 px-3 flex-1 overflow-y-auto min-h-0">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-mono font-500 text-text-muted uppercase tracking-widest">
              Podcasts
            </span>
            <button
              onClick={() => setShowAddPodcast(true)}
              className="w-5 h-5 rounded flex items-center justify-center text-text-muted hover:text-accent hover:bg-accent/10 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-0.5">
            {podcastsData?.map((podcast) => (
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
              <button
                onClick={() => setShowAddPodcast(true)}
                className="w-full px-3 py-2 text-xs text-text-muted hover:text-accent text-left transition-colors"
              >
                + Add your first podcast
              </button>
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
        </div>

        {/* User footer */}
        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <span className="text-accent text-xs font-mono font-medium">
                {user?.username?.[0]?.toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-body font-medium text-text-primary truncate">{user?.username}</p>
            </div>
            <div className="flex items-center gap-1">
              <NavLink
                to="/profile"
                className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-accent transition-colors"
              >
                <User className="w-3.5 h-3.5" />
              </NavLink>
              <button
                onClick={handleLogout}
                className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-red-400 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <AddPodcastModal open={showAddPodcast} onClose={() => setShowAddPodcast(false)} />
    </>
  );
}
