import { useCallback, useState } from 'react';
import {
  Wifi,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Radar,
  Lock,
  LockOpen,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { PageSweep } from '@/components/primitives/PageSweep';
import { GlassCard } from '@/components/primitives/GlassCard';
import { Button } from '@/components/primitives/Button';
import { Badge } from '@/components/primitives/Badge';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Skeleton } from '@/components/primitives/Skeleton';
import { PsyberSurface } from '@/components/cyber/PsyberSurface';
import { HudText } from '@/components/cyber/HudText';
import { fetchWifiSafety, type WifiSafetyResponse, type FindingSeverity } from '@/lib/wifi-api';

type Status = 'idle' | 'loading' | 'success' | 'error';

const SECURITY_LABEL: Record<string, string> = {
  open: 'Open',
  wep: 'WEP',
  wpa: 'WPA',
  wpa2: 'WPA2',
  wpa3: 'WPA3',
  unknown: 'Unknown',
};

const SEVERITY_STYLES: Record<FindingSeverity, string> = {
  info: 'border-cyan-400/30 bg-cyan-400/5 text-cyan-200',
  suspicious: 'border-amber-400/30 bg-amber-400/5 text-amber-200',
  dangerous: 'border-red-500/40 bg-red-500/10 text-red-200',
};

const SEVERITY_LABEL: Record<FindingSeverity, string> = {
  info: 'INFO',
  suspicious: 'SUSPICIOUS',
  dangerous: 'DANGEROUS',
};

function isWeakSecurity(security: string) {
  return security === 'open' || security === 'wep';
}

export function WifiSafetyPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [data, setData] = useState<WifiSafetyResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runCheck = useCallback(async () => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      const result = await fetchWifiSafety();
      setData(result);
      setStatus('success');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong running the check.');
      setStatus('error');
    }
  }, []);

  return (
    <PsyberSurface accent="violet">
      <PageSweep />
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="anim-hud-rise mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-violet-300/70">
              <HudText text="// passive network scan" />
            </p>
            <h1 className="anim-glitch-in mt-2 bg-gradient-to-r from-violet-300 via-fuchsia-200 to-violet-400 bg-clip-text text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl uppercase">
              Wi-Fi Safety
            </h1>
            <p className="mt-2 max-w-xl text-sm text-white/50">
              Checks the Wi-Fi connection visible to this server for weak encryption.
            </p>
          </div>
          <Wifi className="h-10 w-10 shrink-0 text-violet-300/60" aria-hidden="true" />
        </header>

        <div className="mb-8 flex flex-wrap items-center gap-4">
          <Button onClick={runCheck} disabled={status === 'loading'} aria-busy={status === 'loading'}>
            {status === 'loading' ? 'Scanning…' : 'Run safety check'}
          </Button>
          {status === 'success' && (
            <button
              type="button"
              onClick={runCheck}
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-white/40 hover:text-violet-300"
            >
              <RefreshCw className="h-3.5 w-3.5" /> re-scan
            </button>
          )}
        </div>

        {status === 'idle' && (
          <EmptyState
            icon={Radar}
            title="No scan run yet"
            description="Run a safety check to inspect the network this device is connected to."
          />
        )}

        {status === 'loading' && (
          <div className="flex flex-col items-center gap-6 py-16">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <span className="anim-sweep-ring absolute inset-0 rounded-full border border-violet-400/40" />
              <span className="anim-sweep-ring absolute inset-0 rounded-full border border-violet-400/40 [animation-delay:0.5s]" />
              <Radar className="h-9 w-9 text-violet-300" />
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-violet-300/70">
              checking current connection…
            </p>
            <div className="w-full max-w-md space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </div>
        )}

        {status === 'error' && (
          <GlassCard className="border-red-500/30 bg-red-500/5">
            <div className="flex items-start gap-3 p-5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
              <div>
                <p className="font-semibold text-red-200">Scan failed</p>
                <p className="mt-1 text-sm text-red-200/70">{errorMessage}</p>
              </div>
            </div>
          </GlassCard>
        )}

        {status === 'success' && data && (() => {
          const primary = data.networks[0];
          return (
          <div className="anim-hud-rise space-y-8">
            <GlassCard className="border-violet-400/30">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <Badge className="border-violet-400/40 bg-violet-400/10 text-violet-200">
                    CURRENT CONNECTION
                  </Badge>
                  {primary && (
                    <p className="pt-1 text-lg font-semibold text-white">
                      {primary.ssid || '(hidden network)'}
                    </p>
                  )}
                </div>
                {primary && (
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-3">
                    <div>
                      <p className="font-mono uppercase tracking-wider text-white/40">Security</p>
                      <p className="mt-0.5 font-medium text-white">
                        {primary.authentication ?? (SECURITY_LABEL[primary.security] ?? primary.security)}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono uppercase tracking-wider text-white/40">Local IP</p>
                      <p className="mt-0.5 font-mono text-white">{primary.localIp ?? '—'}</p>
                    </div>
                    <div>
                      <p className="font-mono uppercase tracking-wider text-white/40">Band / Signal</p>
                      <p className="mt-0.5 text-white">
                        {[primary.band, primary.signalPercent !== null ? `${primary.signalPercent}%` : null]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>

            <section aria-labelledby="networks-heading" className="space-y-3">
              <h2 id="networks-heading" className="font-mono text-xs uppercase tracking-[0.25em] text-white/40">
                Current network
              </h2>
              {data.networks.length === 0 ? (
                <EmptyState
                  icon={Wifi}
                  title="Current connection unavailable"
                  description="The server could not read an active Wi-Fi connection. Run the server on a machine with direct access to its Wi-Fi interface."
                />
              ) : (
                <ul className="grid gap-4">
                  {data.networks.map((net, i) => (
                    <li
                      key={`${net.bssid ?? net.ssid}-${i}`}
                      className="anim-hud-rise"
                      style={{ animationDelay: `${Math.min(i * 0.05, 0.4)}s` }}
                    >
                      <GlassCard className={net.isCurrentConnection ? 'border-violet-400/40' : undefined}>
                        <div className="space-y-4 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <p className="text-lg font-semibold text-white">{net.ssid || '(hidden network)'}</p>
                              <span className="inline-flex items-center gap-1 text-xs text-white/70">
                                {isWeakSecurity(net.security) ? (
                                  <LockOpen className="h-3.5 w-3.5 text-red-300" />
                                ) : (
                                  <Lock className="h-3.5 w-3.5 text-emerald-300" />
                                )}
                                {net.authentication ?? (SECURITY_LABEL[net.security] ?? net.security)}
                              </span>
                            </div>
                            {net.isCurrentConnection && (
                              <Badge className="border-violet-400/40 bg-violet-400/10 text-violet-200">CONNECTED</Badge>
                            )}
                          </div>

                          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-white/10 pt-4 text-xs sm:grid-cols-3 lg:grid-cols-4">
                            {net.localIp && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Local IPv4</dt>
                                <dd className="mt-0.5 font-mono text-white/85">{net.localIp}</dd>
                              </div>
                            )}
                            {net.subnetMask && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Subnet Mask</dt>
                                <dd className="mt-0.5 font-mono text-white/85">{net.subnetMask}</dd>
                              </div>
                            )}
                            {net.interfaceName && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Interface</dt>
                                <dd className="mt-0.5 text-white/85">{net.interfaceName}</dd>
                              </div>
                            )}
                            {net.bssid && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">AP BSSID</dt>
                                <dd className="mt-0.5 font-mono text-white/85">{net.bssid}</dd>
                              </div>
                            )}
                            {net.band && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Band</dt>
                                <dd className="mt-0.5 text-white/85">{net.band}</dd>
                              </div>
                            )}
                            {net.channel !== null && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Channel</dt>
                                <dd className="mt-0.5 text-white/85">CH {net.channel}</dd>
                              </div>
                            )}
                            {net.radioType && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Radio</dt>
                                <dd className="mt-0.5 text-white/85">{net.radioType}</dd>
                              </div>
                            )}
                            {net.cipher && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Cipher</dt>
                                <dd className="mt-0.5 text-white/85">{net.cipher}</dd>
                              </div>
                            )}
                            {net.signalPercent !== null && (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Signal</dt>
                                <dd className="mt-0.5 text-white/85">{net.signalPercent}%</dd>
                              </div>
                            )}
                            {(net.rxMbps !== null && net.rxMbps !== undefined) ||
                            (net.txMbps !== null && net.txMbps !== undefined) ? (
                              <div>
                                <dt className="font-mono uppercase tracking-wider text-white/40">Link Speed (Rx/Tx)</dt>
                                <dd className="mt-0.5 text-white/85">
                                  {net.rxMbps ?? '—'} / {net.txMbps ?? '—'} Mbps
                                </dd>
                              </div>
                            ) : null}
                            {net.dnsServers && net.dnsServers.length > 0 && (
                              <div className="col-span-2">
                                <dt className="font-mono uppercase tracking-wider text-white/40">DNS Servers</dt>
                                <dd className="mt-0.5 font-mono text-white/85">{net.dnsServers.join(', ')}</dd>
                              </div>
                            )}
                          </dl>
                        </div>
                      </GlassCard>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="findings-heading" className="space-y-3">
              <h2 id="findings-heading" className="font-mono text-xs uppercase tracking-[0.25em] text-white/40">
                Findings
              </h2>
              {data.findings.length === 0 ? (
                <GlassCard>
                  <div className="flex items-start gap-3 p-5">
                    <ShieldQuestion className="mt-0.5 h-5 w-5 shrink-0 text-white/40" />
                    <p className="text-sm text-white/60">
                      No findings were returned for this scan. This does not confirm the network is
                      safe — only that nothing matched the checks that were run.
                    </p>
                  </div>
                </GlassCard>
              ) : (
                <ul className="space-y-2">
                  {data.findings.map((finding, i) => (
                    <li
                      key={i}
                      className={`anim-hud-rise rounded-lg border p-4 ${SEVERITY_STYLES[finding.severity]}`}
                      style={{ animationDelay: `${Math.min(i * 0.05, 0.4)}s` }}
                    >
                      <div className="flex items-center gap-2">
                        {finding.severity === 'info' ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : (
                          <ShieldAlert className="h-4 w-4" />
                        )}
                        <span className="font-mono text-[10px] tracking-widest">{SEVERITY_LABEL[finding.severity]}</span>
                      </div>
                      <p className="mt-1.5 font-medium">{finding.label}</p>
                      <p className="mt-0.5 text-sm opacity-80">{finding.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
          );
        })()}
      </div>
    </PsyberSurface>
  );
}
