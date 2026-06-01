import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SearchIcon } from './Icons';

interface LinkedTextProps {
  text: string;
  onWordClick: (word: string) => void;
  className?: string;
}

declare global {
  interface Window {
    LexiconNative?: {
      openExternalSearch: (query: string) => void;
      consumePendingLookup?: () => string;
    };
  }
}

interface WordMenuState {
  word: string;
  top: number;
  left: number;
}

const LONG_PRESS_MS = 450;
const LONG_PRESS_MOVE_TOLERANCE = 10;
const MENU_WIDTH = 180;
const MENU_HEIGHT = 52;

function getWordElement(target: EventTarget | null) {
  return target instanceof HTMLElement
    ? target.closest<HTMLElement>('[data-word]')
    : null;
}

function openExternalSearch(word: string) {
  const query = `${word} definition`;

  if (window.LexiconNative?.openExternalSearch) {
    window.LexiconNative.openExternalSearch(query);
    return;
  }
}

export function LinkedText({ text, onWordClick, className = '' }: LinkedTextProps) {
  const [wordMenu, setWordMenu] = useState<WordMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const suppressClickRef = useRef(false);
  const pointerStartRef = useRef({ x: 0, y: 0 });

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = undefined;
    }
  }, []);

  const openWordMenu = useCallback((word: string, clientX: number, clientY: number) => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const left = Math.min(Math.max(12, clientX - MENU_WIDTH / 2), viewportWidth - MENU_WIDTH - 12);
    const top = Math.min(Math.max(12, clientY + 8), viewportHeight - MENU_HEIGHT - 12);

    setWordMenu({ word, top, left });
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLSpanElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const target = getWordElement(e.target);
    const word = target?.dataset.word;
    if (word) {
      e.preventDefault();
      onWordClick(word);
    }
  }, [onWordClick]);

  const handleContextMenu = useCallback((e: React.MouseEvent<HTMLSpanElement>) => {
    const target = getWordElement(e.target);
    const word = target?.dataset.word;
    if (!word) return;

    e.preventDefault();
    openWordMenu(word, e.clientX, e.clientY);
  }, [openWordMenu]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    const target = getWordElement(e.target);
    const word = target?.dataset.word;
    if (!word || e.pointerType === 'mouse') return;

    clearLongPressTimer();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = setTimeout(() => {
      suppressClickRef.current = true;
      openWordMenu(word, pointerStartRef.current.x, pointerStartRef.current.y);
    }, LONG_PRESS_MS);
  }, [clearLongPressTimer, openWordMenu]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    const deltaX = Math.abs(e.clientX - pointerStartRef.current.x);
    const deltaY = Math.abs(e.clientY - pointerStartRef.current.y);
    if (deltaX > LONG_PRESS_MOVE_TOLERANCE || deltaY > LONG_PRESS_MOVE_TOLERANCE) {
      clearLongPressTimer();
    }
  }, [clearLongPressTimer]);

  const handlePointerEnd = useCallback(() => {
    clearLongPressTimer();
  }, [clearLongPressTimer]);

  const handleSearch = useCallback(() => {
    if (!wordMenu) return;
    const { word } = wordMenu;
    setWordMenu(null);
    openExternalSearch(word);
  }, [wordMenu]);

  useEffect(() => clearLongPressTimer, [clearLongPressTimer]);

  useEffect(() => {
    if (!wordMenu) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target)) {
        setWordMenu(null);
      }
    };
    const closeMenu = () => setWordMenu(null);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWordMenu(null);
    };

    window.addEventListener('pointerdown', handlePointerDownOutside);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDownOutside);
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [wordMenu]);

  const parts = text.split(/(\s+|[.,;:!?'"()[\]{}\-\/]|\u2014|\u2013)/);

  return (
    <>
      <span
        className={className}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
      >
        {parts.map((part, i) => {
          const trimmed = part.replace(/[^\p{L}'-]/gu, '');
          if (trimmed.length > 1) {
            return (
              <span
                key={i}
                data-word={trimmed.toLowerCase()}
                className="linked-word cursor-pointer hover:text-accent-teal transition-colors duration-150 border-b border-transparent hover:border-accent-teal/30"
              >
                {part}
              </span>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </span>

      {wordMenu && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          className="glass-menu word-search-menu fixed"
          role="menu"
          aria-label={`${wordMenu.word} actions`}
          style={{
            width: `${MENU_WIDTH}px`,
            top: `${wordMenu.top}px`,
            left: `${wordMenu.left}px`,
            zIndex: 10000,
          }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleSearch}
            className="word-search-menu-button text-text-primary hover:bg-card-hover transition-colors"
          >
            <SearchIcon size={16} className="word-search-menu-icon text-text-tertiary" />
            Search
          </button>
        </div>,
        document.body
      )}
    </>
  );
}
