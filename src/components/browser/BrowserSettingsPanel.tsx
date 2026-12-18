import { ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useBrowserStore } from '@/lib/browser-store';
import type { DnsMode } from '@/lib/browser-types';

const DNS_OPTIONS: Array<{ mode: Exclude<DnsMode, 'off'>; label: string; desc: string }> = [
  { mode: 'standard', label: 'Cloudflare Standard (1.1.1.1)', desc: 'Encrypted DoH, no filtering' },
  { mode: 'malware', label: 'Cloudflare Malware (1.1.1.2)', desc: 'Blocks malware & phishing' },
  { mode: 'family', label: 'Cloudflare Family (1.1.1.3)', desc: 'Blocks malware & adult sites' },
];

interface BrowserSettingsPanelProps {
  onClose: () => void;
}

export function BrowserSettingsPanel({ onClose }: BrowserSettingsPanelProps) {
  const settings = useBrowserStore((state) => state.settings);
  const setAllowCookiesDefault = useBrowserStore((state) => state.setAllowCookiesDefault);
  const setBlockTrackers = useBrowserStore((state) => state.setBlockTrackers);
  const setDnsMode = useBrowserStore((state) => state.setDnsMode);

  return (
    <div className="absolute inset-0 z-30 flex justify-end bg-black/50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="h-full w-80 border-l border-white/10 bg-[#080712] p-4"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg text-white">Browser Settings</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-white/50 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 rounded-md border border-white/10 bg-black/40 p-3">
            <div>
              <p className="flex items-center gap-2 text-sm text-white">
                {settings.allowCookiesDefault ? (
                  <ShieldAlert className="h-4 w-4 text-warn" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-cyan" />
                )}
                Allow cookies by default
              </p>
              <p className="mt-1 text-xs text-white/50">
                New tabs start with cookies blocked unless you turn this on. Existing tabs
                keep their own per-tab toggle in the toolbar.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.allowCookiesDefault}
              onChange={(e) => setAllowCookiesDefault(e.target.checked)}
              className="mt-1 h-4 w-4 accent-violet"
            />
          </div>

          <div className="flex items-start justify-between gap-3 rounded-md border border-white/10 bg-black/40 p-3">
            <div>
              <p className="text-sm text-white">Block trackers &amp; ads</p>
              <p className="mt-1 text-xs text-white/50">
                Uses an EasyList/EasyPrivacy-compatible engine on the proxy. Not yet wired
                to a real backend toggle — see AGENTS.md.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.blockTrackers}
              onChange={(e) => setBlockTrackers(e.target.checked)}
              className="mt-1 h-4 w-4 accent-violet"
            />
          </div>

          <div className="rounded-md border border-white/10 bg-black/40 p-3">
            <p className="text-sm text-white">Encrypted DNS (Cloudflare DoH)</p>
            <p className="mt-1 text-xs text-white/50">
              Route proxy DNS lookups over HTTPS instead of plaintext OS DNS.
            </p>
            <div className="mt-2.5 space-y-2">
              {DNS_OPTIONS.map((opt) => {
                const active = settings.dnsMode === opt.mode;
                return (
                  <label
                    key={opt.mode}
                    className="flex cursor-pointer items-start justify-between gap-2 rounded border border-white/10 bg-black/40 p-2"
                  >
                    <div>
                      <p className="text-xs font-medium text-white">{opt.label}</p>
                      <p className="text-[11px] text-white/45">{opt.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => setDnsMode(active ? 'off' : opt.mode)}
                      className="mt-0.5 h-4 w-4 accent-violet"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-md border border-white/10 bg-black/40 p-3">
            <p className="text-sm text-white">Browsing data</p>
            <p className="mt-1 text-xs text-white/50">
              No history or cookies are written to disk. Everything resets when you close a
              tab or reload the app. Bookmarks and these settings are the only things kept.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
