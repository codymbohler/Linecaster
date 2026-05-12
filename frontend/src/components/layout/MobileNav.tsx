import { useState } from 'react';
import { Menu, X, User } from 'lucide-react';
import LinecasterLogo from '@/components/LinecasterLogo';
import Sidebar from './Sidebar';
import { RightSidebar } from './AppLayout';

export default function MobileNav() {
  const [showLeftDrawer, setShowLeftDrawer] = useState(false);
  const [showRightDrawer, setShowRightDrawer] = useState(false);

  return (
    <>
      {/* Mobile Top Nav */}
      <nav className="md:hidden fixed top-0 left-0 right-0 h-12 bg-surface-1 border-b border-border z-40 flex items-center justify-between px-2">
        <button
          onClick={() => setShowLeftDrawer(true)}
          className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6 text-text-primary" />
        </button>

        <div className="flex items-center gap-2.5">
          <LinecasterLogo size={24} className="text-accent" />
          <span className="font-display font-700 text-base text-text-primary">Linecaster</span>
        </div>

        <button
          onClick={() => setShowRightDrawer(true)}
          className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          aria-label="Open profile"
        >
          <User className="w-6 h-6 text-text-primary" />
        </button>
      </nav>

      {/* Left Drawer Overlay */}
      {showLeftDrawer && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setShowLeftDrawer(false)}
        />
      )}

      {/* Left Drawer */}
      <div
        className={`md:hidden fixed left-0 top-0 bottom-0 w-64 bg-surface-1 z-50 transform transition-transform duration-300 ease-out overflow-y-auto ${
          showLeftDrawer ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar isDrawer onClose={() => setShowLeftDrawer(false)} onNavigate={() => setShowLeftDrawer(false)} />
      </div>

      {/* Right Drawer Overlay */}
      {showRightDrawer && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setShowRightDrawer(false)}
        />
      )}

      {/* Right Drawer */}
      <div
        className={`md:hidden fixed right-0 top-0 bottom-0 w-64 bg-surface-1 z-50 transform transition-transform duration-300 ease-out overflow-y-auto ${
          showRightDrawer ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 flex items-center justify-between border-b border-border sticky top-0 bg-surface-1">
          <span className="font-display font-700 text-sm text-text-primary">Profile</span>
          <button
            onClick={() => setShowRightDrawer(false)}
            className="p-1 hover:bg-white/5 rounded-lg transition-colors"
            aria-label="Close profile"
          >
            <X className="w-4 h-4 text-text-primary" />
          </button>
        </div>
        <RightSidebar width={256} isMobile onClose={() => setShowRightDrawer(false)} />
      </div>
    </>
  );
}
