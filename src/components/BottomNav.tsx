import type { Store } from '../hooks/storeTypes';
import type { ViewMode } from '../types';
import type React from 'react';
import { HouseIcon, BookmarkIcon, GearIcon } from './Icons';

interface BottomNavProps {
  store: Store;
}

const BookmarkNavIcon = ({ className = '' }: { className?: string }) => (
  <BookmarkIcon className={className} filled={false} />
);

const NAV_ITEMS: { view: ViewMode; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { view: 'home', label: 'Home', Icon: HouseIcon },
  { view: 'bookmarks', label: 'Saved', Icon: BookmarkNavIcon },
  { view: 'settings', label: 'Settings', Icon: GearIcon },
];

export function BottomNav({ store }: BottomNavProps) {
  return (
    <nav
      className="glass-nav bottom-nav fixed bottom-0 left-0 right-0 z-50"
    >
      <div className="bottom-nav-inner mx-auto grid grid-cols-3 items-center">
        {NAV_ITEMS.map(({ view, label, Icon }) => {
          const isActive = store.view === view || 
            (view === 'home' && store.view === 'definition');

          return (
            <button
              key={view}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => {
                if (view === 'home') {
                  store.setView('home');
                } else {
                  store.setView(view);
                }
              }}
              className={`bottom-nav-button flex w-full items-center justify-center transition-colors duration-150 ${
                isActive ? 'text-accent-teal' : 'text-text-tertiary hover:text-text-secondary'
              }`}
            >
              <Icon className="bottom-nav-icon" />
            </button>
          );
        })}
      </div>
      {/* Safe area padding for mobile */}
      <div className="bottom-nav-safe-area" />
    </nav>
  );
}
