import { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { buildProxyUrl, useBrowserStore } from '@/lib/browser-store';
import { BrowserNewTabPage } from './BrowserNewTabPage';
import type { BrowserTab } from '@/lib/browser-types';

interface BrowserViewportProps {
  tab: BrowserTab;
}

export function BrowserViewport({ tab }: BrowserViewportProps) {
  const updateTab = useBrowserStore((state) => state.updateTab);
  const dnsMode = useBrowserStore((state) => state.settings.dnsMode);
  const blockTrackers = useBrowserStore((state) => state.settings.blockTrackers);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // Local probe error — shown even if the store state hasn't caught up yet
  const [probeError, setProbeError] = useState<string | null>(null);

  useEffect(() => {
    // Clear the iframe when navigating to a blank new tab
    if (!tab.url) {
      if (iframeRef.current) iframeRef.current.src = 'about:blank';
      setProbeError(null);
      return;
    }

    let cancelled = false;
    let timedOut = false;
    const proxyUrl = buildProxyUrl(tab);
    const controller = new AbortController();
    setProbeError(null);

    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
      if (!cancelled) {
        const msg = 'Timed out waiting for the proxy after 20 seconds.';
        setProbeError(msg);
        updateTab(tab.id, { status: 'error', errorMessage: msg });
      }
    }, 20000);

    async function probeAndLoad(): Promise<void> {
      updateTab(tab.id, { status: 'loading' });
      try {
        const res = await fetch(proxyUrl, { method: 'GET', signal: controller.signal });
        if (cancelled) return;

        if (res.status === 403) {
          const details = await res.clone().json().catch(() => null);
          const msg =
            details && typeof details.message === 'string'
              ? details.message
              : 'Blocked (SSRF guard or disallowed scheme).';
          setProbeError(msg);
          updateTab(tab.id, { status: 'blocked', errorMessage: msg });
          return;
        }
        if (!res.ok) {
          const details = await res.clone().json().catch(() => null);
          const msg =
            details && typeof details.message === 'string'
              ? details.message
              : `The proxy returned HTTP ${res.status}.`;
          setProbeError(msg);
          updateTab(tab.id, { status: 'error', errorMessage: msg });
          return;
        }

        const trackersHeader = res.headers.get('x-trackers-blocked');
        const cookiesHeader = res.headers.get('x-cookies-stripped');

        const target = iframeRef.current;
        if (!cancelled && target) {
          setProbeError(null);
          target.src = proxyUrl;
          updateTab(tab.id, {
            status: 'loaded',
            trackersBlocked: trackersHeader ? Number(trackersHeader) : 0,
            cookiesStripped: cookiesHeader === 'true',
            errorMessage: undefined,
          });
        }
      } catch (error) {
        if (!cancelled) {
          const msg = timedOut
            ? 'Timed out waiting for the proxy after 20 seconds.'
            : error instanceof Error
              ? `Proxy request failed: ${error.message}`
              : 'Proxy request failed.';
          setProbeError(msg);
          updateTab(tab.id, { status: 'error', errorMessage: msg });
        }
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void probeAndLoad();

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab.url, tab.allowCookies, blockTrackers, dnsMode]);

  // Show error from local probe state OR from the store — whichever is available
  const displayError = probeError ?? (tab.status === 'error' || tab.status === 'blocked' ? tab.errorMessage : null);

  // Show new tab homepage when there is no URL
  if (!tab.url) {
    return <BrowserNewTabPage tab={tab} />;
  }

  if (displayError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#05050a] text-center px-8">
        <ShieldAlert className="h-10 w-10 text-danger" />
        <p className="font-mono text-sm text-danger">{displayError}</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-[#05050a]">
      {tab.status === 'loading' && (
        <div className="scanlines absolute inset-0 z-10 flex items-center justify-center bg-[#05050a]/90">
          <p className="animate-pulse font-mono text-xs tracking-widest text-cyan">
            ESTABLISHING SECURE TUNNEL...
          </p>
        </div>
      )}
      <iframe
        ref={iframeRef}
        title="browser-viewport"
        className="h-full w-full border-0 bg-white"
        sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
      />
    </div>
  );
}
