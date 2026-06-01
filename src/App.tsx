import { useEffect } from 'react';
import { useStore } from './hooks/useStore';
import { HomeView } from './components/HomeView';
import { DefinitionView } from './components/DefinitionView';
import { BookmarksView } from './components/BookmarksView';
import { SettingsView } from './components/SettingsView';
import { ActionPill } from './components/ActionPill';
import { BottomNav } from './components/BottomNav';

export default function App() {
  const store = useStore();
  const { lookupWord, setView } = store;

  useEffect(() => {
    const handleNativeBack = () => {
      const activeElement = document.activeElement;
      if (
        activeElement instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeElement.tagName)
      ) {
        activeElement.blur();
      }

      setView('home');
    };

    window.addEventListener('lexicon:nativeback', handleNativeBack);
    return () => window.removeEventListener('lexicon:nativeback', handleNativeBack);
  }, [setView]);

  useEffect(() => {
    const lookupNativeWord = (word: string | undefined) => {
      const trimmed = word?.trim();
      if (trimmed) {
        lookupWord(trimmed);
      }
    };

    const handleNativeLookup = (event: Event) => {
      const nativeWord = window.LexiconNative?.consumePendingLookup?.();
      const eventWord = (event as CustomEvent<{ word?: string }>).detail?.word;
      lookupNativeWord(nativeWord || eventWord);
    };

    window.addEventListener('lexicon:lookup', handleNativeLookup);
    lookupNativeWord(window.LexiconNative?.consumePendingLookup?.());

    return () => window.removeEventListener('lexicon:lookup', handleNativeLookup);
  }, [lookupWord]);

  const renderView = () => {
    switch (store.view) {
      case 'home':
        return <HomeView store={store} />;
      case 'definition':
        return <DefinitionView store={store} />;
      case 'bookmarks':
        return <BookmarksView store={store} />;
      case 'history':
        return <BookmarksView store={store} />;
      case 'settings':
        return <SettingsView store={store} />;
      default:
        return <HomeView store={store} />;
    }
  };

  return (
    <div
      id="app-wrapper"
      className="h-full w-full bg-canvas text-text-primary relative flex flex-col overflow-hidden"
      data-theme={store.theme}
      style={{ fontSize: `${store.uiSize}px` }}
    >
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden page-enter" key={store.view + (store.currentEntry?.word || '')}>
        {renderView()}
      </div>
      {store.view === 'definition' && store.currentEntry && (
        <ActionPill store={store} />
      )}
      <BottomNav store={store} />
    </div>
  );
}
