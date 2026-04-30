// src/components/layout/AppLayout.tsx
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import PlayerBar from '../player/PlayerBar';
import { usePlayerStore } from '@/store/playerStore';

export default function AppLayout() {
  const episode = usePlayerStore((s) => s.episode);

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <Sidebar />
      <main
        className="flex-1 overflow-y-auto"
        style={{ paddingBottom: episode ? '88px' : '0' }}
      >
        <Outlet />
      </main>
      {episode && <PlayerBar />}
    </div>
  );
}
