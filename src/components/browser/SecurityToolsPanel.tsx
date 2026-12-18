import { useEffect, useState } from 'react';
import { Lock, Loader2, Shield, X } from 'lucide-react';
import { browserApiUrl, useBrowserStore } from '@/lib/browser-store';
import type { BrowserTab, SiteInspectionResult } from '@/lib/browser-types';

interface SecurityToolsPanelProps {
  tab: BrowserTab;
  onClose: () => void;
}

export function SecurityToolsPanel({ tab, onClose }: SecurityToolsPanelProps) {
  const [activeTab, setActiveTab] = useState<'site' | 'password'>('site');

  return (
    <div className="absolute right-3 top-2 z-20 w-96 rounded-md border border-white/10 bg-[#080712] shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="font-mono text-xs tracking-wide text-white/70">SECURITY TOOLS</span>
        <button type="button" onClick={onClose} className="rounded p-1 text-white/50 hover:bg-white/10">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex border-b border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab('site')}
          className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 font-mono text-[11px] ${
            activeTab === 'site' ? 'bg-white/5 text-white' : 'text-white/40 hover:text-white/70'
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          SITE REPORT
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('password')}
          className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 font-mono text-[11px] ${
            activeTab === 'password' ? 'bg-white/5 text-white' : 'text-white/40 hover:text-white/70'
          }`}
        >
          <Lock className="h-3.5 w-3.5" />
          PASSWORD CHECK
        </button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {activeTab === 'site' ? <SiteReportTab url={tab.url} /> : <PasswordCheckerTab />}
      </div>
    </div>
  );
}

function SiteReportTab({ url }: { url: string }) {
  const dnsMode = useBrowserStore((state) => state.settings.dnsMode ?? 'off');
  const [result, setResult] = useState<SiteInspectionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(browserApiUrl(`/api/browser/inspect?url=${encodeURIComponent(url)}&dns=${encodeURIComponent(dnsMode)}`))
      .then((res) => res.json())
      .then((data: unknown) => {
        if (cancelled) return;
        if (data && typeof data === 'object' && 'error' in data) {
          const message = (data as { message?: string }).message ?? 'Inspection failed.';
          setError(message);
          setResult(null);
        } else {
          setResult(data as SiteInspectionResult);
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not reach the inspection endpoint.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-white/50">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="font-mono text-xs">Scanning...</span>
      </div>
    );
  }

  if (error || !result) {
    return (
      <p className="px-3 py-6 text-center font-mono text-xs text-danger">
        {error ?? 'No data.'}
      </p>
    );
  }

  return (
    <div className="space-y-3 p-3 text-xs">
      <div>
        <p className="text-white/50">Hostname</p>
        <p className="font-mono text-white">{result.hostname}</p>
      </div>

      {result.homographWarning && (
        <div className="rounded border border-warn/40 bg-warn/10 p-2 font-mono text-warn">
          This hostname uses punycode (non-Latin characters). Double-check it's the
          site you meant to visit.
        </div>
      )}

      <div>
        <p className="text-white/50">Resolved address(es)</p>
        <p className="font-mono text-white">
          {result.addresses.length > 0 ? result.addresses.join(', ') : 'unknown'}
        </p>
      </div>

      <div>
        <p className="text-white/50">Security headers</p>
        <p className="font-mono text-white">
          {result.headerScore}/{result.headerMax} present
        </p>
        <ul className="mt-1 space-y-0.5">
          {result.headerFindings.map((f) => (
            <li key={f.header} className={f.present ? 'text-cyan' : 'text-white/30'}>
              {f.present ? '✓' : '✗'} {f.header}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-white/50">TLS certificate</p>
        {result.certificate.error ? (
          <p className="font-mono text-danger">{result.certificate.error}</p>
        ) : (
          <>
            <p className="font-mono text-white">
              {result.certificate.valid ? (
                <span className="text-cyan">Valid</span>
              ) : (
                <span className="text-danger">Not trusted</span>
              )}
              {' · '}
              {result.certificate.issuer ?? 'unknown issuer'}
            </p>
            {typeof result.certificate.daysRemaining === 'number' && (
              <p className="text-white/50">{result.certificate.daysRemaining} days remaining</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

type PasswordCheckStatus = 'idle' | 'checking' | 'done' | 'error';

function PasswordCheckerTab() {
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<PasswordCheckStatus>('idle');
  const [count, setCount] = useState<number | null>(null);

  async function check(): Promise<void> {
    if (!password) return;
    if (!window.crypto?.subtle) {
      setStatus('error');
      return;
    }
    setStatus('checking');
    try {
      const encoder = new TextEncoder();
      const digest = await window.crypto.subtle.digest('SHA-1', encoder.encode(password));
      const hashHex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
      const prefix = hashHex.slice(0, 5);
      const suffix = hashHex.slice(5);

      const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
      const text = await res.text();
      const match = text
        .split('\n')
        .map((line) => line.trim())
        .find((line) => line.split(':')[0] === suffix);

      setCount(match ? Number(match.split(':')[1] ?? 0) : 0);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="space-y-3 p-3 text-xs">
      <p className="text-white/50">
        Checked via Have I Been Pwned's k-anonymity API. Only a 5-character hash
        prefix of your password ever leaves your device — the real password
        never does.
      </p>
      <div className="flex gap-2">
        <input
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setStatus('idle');
          }}
          placeholder="Password to check"
          className="min-w-0 flex-1 rounded border border-white/10 bg-black/60 px-2 py-1.5 font-mono text-white outline-none"
        />
        <button
          type="button"
          onClick={() => void check()}
          className="shrink-0 rounded border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-white hover:bg-white/10"
        >
          Check
        </button>
      </div>

      {status === 'checking' && (
        <div className="flex items-center gap-2 text-white/50">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          checking...
        </div>
      )}
      {status === 'error' && (
        <p className="text-danger">Could not reach the breach-check service.</p>
      )}
      {status === 'done' && count !== null && count > 0 && (
        <p className="rounded border border-danger/40 bg-danger/10 p-2 text-danger">
          Found in {count.toLocaleString()} known breaches. Change it if you use it anywhere.
        </p>
      )}
      {status === 'done' && count === 0 && (
        <p className="rounded border border-cyan/40 bg-cyan/10 p-2 text-cyan">
          Not found in known breaches.
        </p>
      )}
    </div>
  );
}
