import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Bookmark, BrowserSettings, BrowserTab, DnsMode } from './browser-types';

const API_BASE = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export function browserApiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

function createTab(url: string, allowCookies: boolean): BrowserTab {
  return {
    id: crypto.randomUUID(),
    sessionId: crypto.randomUUID(),
    url,
    inputValue: url,
    title: url || 'New Tab',
    status: 'idle',
    allowCookies,
    trackersBlocked: 0,
    cookiesStripped: !allowCookies,
    history: url ? [url] : [],
    historyIndex: url ? 0 : -1,
  };
}

function resolveUrlOrSearch(rawInput: string): string {
  const trimmed = rawInput.trim();
  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) || /^[\w-]+(\.[\w-]+)+(\/|$)/i.test(trimmed);
  if (!looksLikeUrl) {
    return `https://duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`;
  }
  return trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
}

interface BrowserState {
  tabs: BrowserTab[];
  activeTabId: string;
  bookmarks: Bookmark[];
  settings: BrowserSettings;

  addTab: () => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, patch: Partial<BrowserTab>) => void;
  navigate: (id: string, rawUrl: string) => void;
  goBack: (id: string) => void;
  goForward: (id: string) => void;

  addBookmark: (title: string, url: string) => void;
  removeBookmark: (id: string) => void;

  setAllowCookiesDefault: (value: boolean) => void;
  setBlockTrackers: (value: boolean) => void;
  setDnsMode: (mode: DnsMode) => void;
}

const initialTab = createTab('', false);

export const useBrowserStore = create<BrowserState>()(
  persist(
    (set, get) => ({
      tabs: [initialTab],
      activeTabId: initialTab.id,
      bookmarks: [],
      settings: {
        allowCookiesDefault: false,
        blockTrackers: true,
        dnsMode: 'off',
      },

      addTab: () => {
        const tab = createTab('', get().settings.allowCookiesDefault);
        set((state) => ({ tabs: [...state.tabs, tab], activeTabId: tab.id }));
      },

      closeTab: (id) => {
        set((state) => {
          const remaining = state.tabs.filter((tab) => tab.id !== id);
          if (remaining.length === 0) {
            const fresh = createTab('', state.settings.allowCookiesDefault);
            return { tabs: [fresh], activeTabId: fresh.id };
          }
          if (state.activeTabId !== id) {
            return { tabs: remaining };
          }
          // Active tab is being closed — pick the tab to the left, or the first tab
          const closedIndex = state.tabs.findIndex((tab) => tab.id === id);
          const nextTab = remaining[Math.max(0, closedIndex - 1)] ?? remaining[0];
          return { tabs: remaining, activeTabId: nextTab.id };
        });
      },

      setActiveTab: (id) => set({ activeTabId: id }),

      updateTab: (id, patch) => {
        set((state) => ({
          tabs: state.tabs.map((tab) => (tab.id === id ? { ...tab, ...patch } : tab)),
        }));
      },

      navigate: (id, rawUrl) => {
        const trimmed = rawUrl.trim();
        if (!trimmed) return;
        const resolvedUrl = resolveUrlOrSearch(trimmed);

        set((state) => ({
          tabs: state.tabs.map((tab) => {
            if (tab.id !== id) return tab;
            const truncated = tab.history.slice(0, tab.historyIndex + 1);
            const newHistory = [...truncated, resolvedUrl];
            return {
              ...tab,
              url: resolvedUrl,
              inputValue: resolvedUrl,
              title: resolvedUrl,
              status: 'loading' as const,
              trackersBlocked: 0,
              history: newHistory,
              historyIndex: newHistory.length - 1,
            };
          }),
        }));
      },

      goBack: (id) => {
        set((state) => ({
          tabs: state.tabs.map((tab) => {
            if (tab.id !== id || tab.historyIndex <= 0) return tab;
            const newIndex = tab.historyIndex - 1;
            const url = tab.history[newIndex];
            if (!url) return tab;
            return { ...tab, historyIndex: newIndex, url, inputValue: url, status: 'loading' as const };
          }),
        }));
      },

      goForward: (id) => {
        set((state) => ({
          tabs: state.tabs.map((tab) => {
            if (tab.id !== id || tab.historyIndex >= tab.history.length - 1) return tab;
            const newIndex = tab.historyIndex + 1;
            const url = tab.history[newIndex];
            if (!url) return tab;
            return { ...tab, historyIndex: newIndex, url, inputValue: url, status: 'loading' as const };
          }),
        }));
      },

      addBookmark: (title, url) => {
        set((state) => {
          if (state.bookmarks.some((b) => b.url === url)) return state;
          return {
            bookmarks: [
              { id: crypto.randomUUID(), title, url, addedAt: new Date().toISOString() },
              ...state.bookmarks,
            ],
          };
        });
      },

      removeBookmark: (id) => {
        set((state) => ({ bookmarks: state.bookmarks.filter((b) => b.id !== id) }));
      },

      setAllowCookiesDefault: (value) =>
        set((state) => ({ settings: { ...state.settings, allowCookiesDefault: value } })),
      setBlockTrackers: (value) =>
        set((state) => ({ settings: { ...state.settings, blockTrackers: value } })),
      setDnsMode: (mode) =>
        set((state) => ({ settings: { ...state.settings, dnsMode: mode } })),
    }),
    {
      name: 'psybersec-browser',
      partialize: (state) => ({ bookmarks: state.bookmarks, settings: state.settings }),
    },
  ),
);

export function buildProxyUrl(tab: BrowserTab): string {
  const { blockTrackers, dnsMode } = useBrowserStore.getState().settings;
  const params = new URLSearchParams({
    url: tab.url,
    rtype: 'document',
    doc: tab.url,
    cookies: String(tab.allowCookies),
    block: String(blockTrackers),
    dns: dnsMode ?? 'off',
    sid: tab.sessionId,
  });
  return browserApiUrl(`/api/browser/proxy?${params.toString()}`);
}
