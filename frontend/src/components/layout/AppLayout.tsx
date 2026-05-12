// src/components/layout/AppLayout.tsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useRef, useState, useCallback, useEffect } from 'react';
import Sidebar from './Sidebar';
import PlayerBar from '../player/PlayerBar';
import MobileNav from './MobileNav';
import { usePlayerStore } from '@/store/playerStore';
import { useAuthStore } from '@/store/authStore';
import { User, LogOut } from 'lucide-react';

const MIN_LEFT_WIDTH = 180;
const MAX_LEFT_WIDTH = 400;
const DEFAULT_LEFT_WIDTH = 240;

const MIN_RIGHT_WIDTH = 160;
const MAX_RIGHT_WIDTH = 380;
const DEFAULT_RIGHT_WIDTH = 220;

export function RightSidebar({ width, isMobile, onClose }: { width: number; isMobile?: boolean; onClose?: () => void }) {
  const { user, logout } = useAuthStore();
  const { pause, audioRef } = usePlayerStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    pause();
    if (audioRef) { audioRef.src = ''; }
    logout();
    navigate('/login');
  };

  return (
    <aside
      className="flex-shrink-0 flex flex-col bg-surface-1 border-l border-border"
      style={{ width }}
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

function useDragResize(
  defaultWidth: number,
  min: number,
  max: number,
  direction: 'left' | 'right'
) {
  const [width, setWidth] = useState(defaultWidth);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(0);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      isDragging.current = true;
      dragStartX.current = e.clientX;
      dragStartWidth.current = width;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    [width]
  );

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const delta = e.clientX - dragStartX.current;
      // Left sidebar grows rightward, right sidebar grows leftward
      const adjusted = direction === 'left' ? delta : -delta;
      const newWidth = Math.min(max, Math.max(min, dragStartWidth.current + adjusted));
      setWidth(newWidth);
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
  }, [min, max, direction]);

  return { width, onMouseDown };
}

export default function AppLayout() {
  const left = useDragResize(DEFAULT_LEFT_WIDTH, MIN_LEFT_WIDTH, MAX_LEFT_WIDTH, 'left');
  const right = useDragResize(DEFAULT_RIGHT_WIDTH, MIN_RIGHT_WIDTH, MAX_RIGHT_WIDTH, 'right');

  return (
    <div className="flex flex-col h-screen bg-surface overflow-hidden">
      {/* Mobile Navigation */}
      <MobileNav />

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden pt-12 md:pt-0">
        {/* Left sidebar - hidden on mobile */}
        <div className="hidden md:flex flex-shrink-0" style={{ width: left.width }}>
          <Sidebar />
        </div>

        {/* Left drag handle - hidden on mobile */}
        <div
          onMouseDown={left.onMouseDown}
          className="hidden md:flex w-1 flex-shrink-0 cursor-col-resize group relative"
          style={{ background: 'transparent' }}
        >
          <div className="absolute inset-y-0 left-0 w-px bg-border group-hover:bg-white/20 transition-colors" />
        </div>

        <main
          className="flex-1 overflow-y-auto min-w-0"
          style={{ paddingBottom: '88px' }}
        >
          <Outlet />
        </main>

        {/* Right drag handle - hidden on mobile */}
        <div
          onMouseDown={right.onMouseDown}
          className="hidden md:flex w-1 flex-shrink-0 cursor-col-resize group relative"
          style={{ background: 'transparent' }}
        >
          <div className="absolute inset-y-0 left-0 w-px bg-border group-hover:bg-white/20 transition-colors" />
        </div>

        {/* Right sidebar - hidden on mobile */}
        <div className="hidden md:block flex-shrink-0">
          <RightSidebar width={right.width} />
        </div>
      </div>

      {/* Player Bar */}
      <PlayerBar />
    </div>
  );
}
