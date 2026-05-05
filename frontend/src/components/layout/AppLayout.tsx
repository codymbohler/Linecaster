// src/components/layout/AppLayout.tsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import PlayerBar from '../player/PlayerBar';
import { usePlayerStore } from '@/store/playerStore';
import { useAuthStore } from '@/store/authStore';
import { User, LogOut } from 'lucide-react';

function TopBar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-12 flex-shrink-0 flex items-center justify-end px-6 border-b border-border bg-surface-1/60 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
          <span className="text-accent text-xs font-mono font-medium">
            {user?.username?.[0]?.toUpperCase()}
          </span>
        </div>
        <span className="text-xs font-body font-medium text-text-secondary pr-2 border-r border-border">
          {user?.username}
        </span>
        <NavLink
          to="/profile"
          className="w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-accent hover:bg-accent/10 transition-colors"
          title="Profile"
        >
          <User className="w-3.5 h-3.5" />
        </NavLink>
        <button
          onClick={handleLogout}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-red-400 hover:bg-red-400/10 transition-colors"
          title="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const episode = usePlayerStore((s) => s.episode);

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main
          className="flex-1 overflow-y-auto"
          style={{ paddingBottom: episode ? '88px' : '0' }}
        >
          <Outlet />
        </main>
      </div>
      {episode && <PlayerBar />}
    </div>
  );
}
