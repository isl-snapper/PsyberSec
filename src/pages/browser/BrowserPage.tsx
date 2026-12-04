import { useState } from 'react';
import { useBrowserStore } from '@/lib/browser-store';
import { BrowserTabBar } from '@/components/browser/BrowserTabBar';
import { BrowserToolbar } from '@/components/browser/BrowserToolbar';
import { BrowserViewport } from '@/components/browser/BrowserViewport';
import { BookmarksPanel } from '@/components/browser/BookmarksPanel';
import { BrowserSettingsPanel } from '@/components/browser/BrowserSettingsPanel';
import { SecurityToolsPanel } from '@/components/browser/SecurityToolsPanel';

type PanelName = 'bookmarks' | 'settings' | 'security' | null;

export function BrowserPage() {
  const tabs = useBrowserStore((state) => state.tabs);
  const activeTabId = useBrowserStore((state) => state.activeTabId);
  const navigate = useBrowserStore((state) => state.navigate);
  const [openPanel, setOpenPanel] = useState<PanelName>(null);

  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  if (!activeTab) {
    return null;
  }

  function togglePanel(panel: PanelName): void {
    setOpenPanel((current) => (current === panel ? null : panel));
  }

  return (
    <div className="relative flex h-[calc(100vh-3.5rem)] flex-col bg-[#05050a]">
      <BrowserTabBar />
      <BrowserToolbar
        tab={activeTab}
        onOpenBookmarks={() => togglePanel('bookmarks')}
        onOpenSettings={() => togglePanel('settings')}
        onOpenSecurityTools={() => togglePanel('security')}
      />
      <div className="relative min-h-0 flex-1">
        {/* Render every tab's viewport; only the active one is visible.
            This keeps iframes alive across tab switches so state is preserved. */}
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className="absolute inset-0"
            style={{ visibility: tab.id === activeTabId ? 'visible' : 'hidden' }}
          >
            <BrowserViewport tab={tab} />
          </div>
        ))}
        {openPanel === 'bookmarks' && (
          <BookmarksPanel
            onClose={() => setOpenPanel(null)}
            onOpenUrl={(url) => {
              navigate(activeTab.id, url);
              setOpenPanel(null);
            }}
          />
        )}
        {openPanel === 'security' && (
          <SecurityToolsPanel tab={activeTab} onClose={() => setOpenPanel(null)} />
        )}
        {openPanel === 'settings' && <BrowserSettingsPanel onClose={() => setOpenPanel(null)} />}
      </div>
    </div>
  );
}

export default BrowserPage;
