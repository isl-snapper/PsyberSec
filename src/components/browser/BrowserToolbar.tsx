import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  Lock,
  Search,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Star,
  Bookmark,
  Settings,
} from 'lucide-react';
import { useBrowserStore } from '@/lib/browser-store';
import type { BrowserTab } from '@/lib/browser-types';

interface BrowserToolbarProps {
  tab: BrowserTab;
  onOpenBookmarks: () => void;
  onOpenSettings: () => void;
  onOpenSecurityTools: () => void;
}

export function BrowserToolbar({
  tab,
  onOpenBookmarks,
  onOpenSettings,
  onOpenSecurityTools,
}: BrowserToolbarProps) {
  const navigate = useBrowserStore((state) => state.navigate);
  const goBack = useBrowserStore((state) => state.goBack);
  const goForward = useBrowserStore((state) => state.goForward);
  const updateTab = useBrowserStore((state) => state.updateTab);
  const addBookmark = useBrowserStore((state) => state.addBookmark);
  const bookmarks = useBrowserStore((state) => state.bookmarks);
  const [inputValue, setInputValue] = useState(tab.inputValue);

  // Keep address bar in sync when the active tab changes or navigates
  useEffect(() => {
    setInputValue(tab.inputValue);
  }, [tab.id, tab.inputValue]);

  const isBookmarked = bookmarks.some((b) => b.url === tab.url);
  const canGoBack = tab.historyIndex > 0;
  const canGoForward = tab.historyIndex < tab.history.length - 1;

  function handleSubmit(e: FormEvent): void {
    e.preventDefault();
    navigate(tab.id, inputValue);
  }

  function toggleCookies(): void {
    updateTab(tab.id, { allowCookies: !tab.allowCookies, status: 'loading' });
  }

  function toggleBookmark(): void {
    if (isBookmarked) return;
    addBookmark(tab.title || tab.url, tab.url);
  }

  return (
    <div className="flex h-12 items-center gap-2 border-b border-white/10 bg-[#080712] px-3">
      <button
        type="button"
        onClick={() => goBack(tab.id)}
        disabled={!canGoBack}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Back"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => goForward(tab.id)}
        disabled={!canGoForward}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Forward"
      >
        <ArrowRight className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => navigate(tab.id, tab.url)}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Reload"
      >
        <RotateCw className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => navigate(tab.id, 'https://duckduckgo.com')}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Home"
      >
        <Home className="h-4 w-4" />
      </button>

      <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-white/10 bg-black/60 px-3 py-1.5">
          {tab.url.startsWith('https://') ? (
            <Lock className="h-3.5 w-3.5 shrink-0 text-cyan" />
          ) : (
            <Search className="h-3.5 w-3.5 shrink-0 text-white/40" />
          )}
          <input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search or enter address"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-white/90 outline-none placeholder:text-white/30"
          />
        </div>
      </form>

      <button
        type="button"
        onClick={toggleCookies}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        title={tab.allowCookies ? 'Cookies allowed for this tab' : 'Cookies blocked for this tab'}
      >
        {tab.allowCookies ? (
          <ShieldAlert className="h-4 w-4 text-warn" />
        ) : (
          <ShieldCheck className="h-4 w-4 text-cyan" />
        )}
      </button>

      {tab.trackersBlocked > 0 && (
        <span className="whitespace-nowrap rounded border border-magenta/40 bg-magenta/10 px-2 py-0.5 font-mono text-[11px] text-magenta">
          {tab.trackersBlocked} blocked
        </span>
      )}

      <button
        type="button"
        onClick={onOpenSecurityTools}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Security tools"
        title="Site report & password checker"
      >
        <Shield className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={toggleBookmark}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Bookmark this page"
      >
        <Star className={isBookmarked ? 'h-4 w-4 fill-violet text-violet' : 'h-4 w-4'} />
      </button>
      <button
        type="button"
        onClick={onOpenBookmarks}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Open bookmarks"
      >
        <Bookmark className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Browser settings"
      >
        <Settings className="h-4 w-4" />
      </button>
    </div>
  );
}
