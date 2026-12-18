import { Globe, Plus, X } from 'lucide-react';
import { useBrowserStore } from '@/lib/browser-store';

export function BrowserTabBar() {
  const tabs = useBrowserStore((state) => state.tabs);
  const activeTabId = useBrowserStore((state) => state.activeTabId);
  const setActiveTab = useBrowserStore((state) => state.setActiveTab);
  const closeTab = useBrowserStore((state) => state.closeTab);
  const addTab = useBrowserStore((state) => state.addTab);

  return (
    <div className="flex h-10 items-stretch gap-1 overflow-x-auto border-b border-white/10 bg-black px-2 pt-1.5">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`group flex max-w-[200px] shrink-0 items-center gap-2 rounded-t-md border border-b-0 px-3 py-1.5 text-xs transition-colors ${
              isActive
                ? 'border-white/10 bg-[#080712] text-white'
                : 'border-transparent bg-transparent text-white/50 hover:bg-white/5'
            }`}
          >
            <Globe className="h-3 w-3 shrink-0 text-violet-soft" />
            <span className="truncate font-mono">{tab.title || 'New Tab'}</span>
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className="ml-auto rounded p-0.5 opacity-0 hover:bg-white/10 group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={addTab}
        className="flex shrink-0 items-center justify-center rounded p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
        aria-label="New tab"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
