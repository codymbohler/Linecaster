// src/components/layout/AppLayout.tsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useRef, useState, useCallback, useEffect } from 'react';
import Sidebar from './Sidebar';
import PlayerBar from '../player/PlayerBar';
import { usePlayerStore } from '@/store/playerStore';
import { useAuthStore } from '@/store/authStore';
import { User, LogOut, Settings } from 'lucide-react';

const MIN_SIDEBAR_WIDTH = 180;
const MAX_SIDEBAR_WIDTH = 400;
const DEFAULT_SIDEBAR_WIDTH = 240;
const RIGHT_SIDEBAR_WIDTH = 220;

function RightSidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className="flex-shrink-0 flex flex-col bg-surface-1 border-l border-border"
      style={{ width: RIGHT_SIDEBAR_WIDTH }}
    >
      {/* User card */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
            <span className="text-accent text-sm font-mono font-medium">
              {user?.username?.[0]?.toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-body font-medium text-text-primary truncate">
              {user?.username}
            </p>
            <p className="text-xs text-text-muted truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-3 space-y-0.5">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-body font-medium transition-all duration-150 ${
              isActive
                ? 'bg-accent/10 text-accent'
                : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <User className={`w-4 h-4 ${isActive ? 'text-accent' : ''}`} strokeWidth={isActive ? 2.5 : 2} />
              Profile
            </>
          )}
        </NavLink>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-body font-medium text-text-secondary hover:text-red-400 hover:bg-red-400/8 transition-all duration-150"
        >
          <LogOut className="w-4 h-4" strokeWidth={2} />
          Sign out
        </button>
      </div>
    </aside>
  );
}

export default function AppLayout() {
  const episode = usePlayerStore((s) => s.episode);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(0);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    dragStartX.current = e.clientX;
    dragStartWidth.current = sidebarWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [sidebarWidth]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const delta = e.clientX - dragStartX.current;
      const newWidth = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, dragStartWidth.current + delta)
      );
      setSidebarWidth(newWidth);
    };

    const onMouseUp = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  return (
    <div className="flex h-screen bg-surface overflow-hidden">

      {/* Left sidebar — controlled width */}
      <div className="flex-shrink-0 flex" style={{ width: sidebarWidth }}>
        <Sidebar />
      </div>

      {/* Drag handle */}
      <div
        onMouseDown={onMouseDown}
        className="w-1 flex-shrink-0 cursor-col-resize hover:bg-accent/40 active:bg-accent/60 transition-colors group relative"
        style={{ background: 'transparent' }}
      >
        {/* Visual indicator on hover */}
        <div className="absolute inset-y-0 left-0 w-px bg-border group-hover:bg-accent/40 transition-colors" />
      </div>

      {/* Main content — centered between sidebars */}
      <main
        className="flex-1 overflow-y-auto min-w-0"
        style={{ paddingBottom: episode ? '88px' : '0' }}
      >
        <Outlet />
      </main>

      {/* Right sidebar */}
      <RightSidebar />

      {episode && <PlayerBar />}
    </div>
  );
}

