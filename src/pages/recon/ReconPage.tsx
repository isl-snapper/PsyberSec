import { useCallback, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { ScanSearch, Lock, LockOpen, Globe, ShieldCheck, AlertTriangle, FileText, RefreshCw } from 'lucide-react';
import { PageSweep } from '@/components/primitives/PageSweep';
import { GlassCard } from '@/components/primitives/GlassCard';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Skeleton } from '@/components/primitives/Skeleton';
import { PsyberSurface } from '@/components/cyber/PsyberSurface';
import { HudText } from '@/components/cyber/HudText';
import { fetchRecon, type ReconResult, type ReconSection } from '@/lib/recon-api';

type Status = 'idle' | 'loading' | 'success' | 'error';

function looksLikeTarget(value: string) {
  const v = value.trim();
  if (!v) return false;
  return /^https?:\/\//i.test(v) || /^[a-z0-9.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(v);
}

function SectionShell({
  icon: Icon,
  title,
  delay,
  children,
}: {
  icon: typeof Globe;
  title: string;
  delay: number;
  children: ReactNode;
}) {
  return (
    <div className="anim-hud-rise" style={{ animationDelay: `${delay}s` }}>
      <GlassCard>
        <div className="space-y-3 p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Icon className="h-4 w-4 text-pink-300" />
            <h3 className="font-mono text-xs uppercase tracking-[0.25em] text-white/60">{title}</h3>
          </div>
          {children}
        </div>
      </GlassCard>
    </div>
  );
}

function SectionBody<T>({ section, render }: { section: ReconSection<T>; render: (data: T) => ReactNode }) {
  if (section.status === 'unavailable') {
    return <p className="text-sm text-white/40">Not returned by this lookup.</p>;
  }
  if (section.status === 'failed') {
    return (
      <div className="flex items-start gap-2 text-amber-200/80">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="text-sm">{section.error ?? 'This check failed independently of the others.'}</p>
      </div>
    );
  }
  return <>{section.data ? render(section.data) : null}</>;
}

export function ReconPage() {
  const [target, setTarget] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<ReconResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const submit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!looksLikeTarget(target)) {
        setValidationError('Enter a domain or URL, e.g. example.com');
        return;
      }
      setValidationError(null);
      setStatus('loading');
      setErrorMessage(null);
      try {
        const data = await fetchRecon(target.trim());
        setResult(data);
        setStatus('success');
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'The recon lookup could not be completed.');
        setStatus('error');
      }
    },
    [target],
  );

  return (
    <PsyberSurface accent="magenta">
      <PageSweep />
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="anim-hud-rise mb-8">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-pink-300/70">
            <HudText text="// domain intelligence lookup" />
          </p>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="anim-glitch-in bg-gradient-to-r from-pink-300 via-fuchsia-200 to-pink-400 bg-clip-text text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl uppercase">
              Recon
            </h1>
            <ScanSearch className="h-9 w-9 text-pink-300/60" aria-hidden="true" />
          </div>
          <p className="mt-2 max-w-xl text-sm text-white/50">
            Independent WHOIS, DNS, SSL, and security-header checks. This is informational
            reconnaissance, not a penetration test — a clean result does not prove a site is secure.
          </p>
        </header>

        <form onSubmit={submit} className="mb-10 flex flex-col gap-3 sm:flex-row" noValidate>
          <div className="flex-1">
            <label htmlFor="recon-target" className="sr-only">
              Domain or URL
            </label>
            <Input
              id="recon-target"
              value={target}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setTarget(e.target.value)}
              placeholder="example.com or https://example.com"
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? 'recon-target-error' : undefined}
            />
            {validationError && (
              <p id="recon-target-error" className="mt-1.5 text-xs text-red-300">
                {validationError}
              </p>
            )}
          </div>
          <Button type="submit" disabled={status === 'loading'} aria-busy={status === 'loading'}>
            {status === 'loading' ? 'Looking up…' : 'Run lookup'}
          </Button>
        </form>

        {status === 'idle' && (
          <EmptyState
            icon={ScanSearch}
            title="No lookup yet"
            description="Enter a domain or URL to run WHOIS, DNS, SSL, and security-header checks."
          />
        )}

        {status === 'loading' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <GlassCard key={i}>
                <div className="space-y-3 p-5">
                  <div className="flex items-center gap-2">
                    <Lock className="anim-caret h-4 w-4 text-pink-300/70" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </GlassCard>
            ))}
          </div>
        )}

        {status === 'error' && (
          <GlassCard className="border-red-500/30 bg-red-500/5">
            <div className="flex items-start gap-3 p-5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
              <div>
                <p className="font-semibold text-red-200">Lookup failed</p>
                <p className="mt-1 text-sm text-red-200/70">{errorMessage}</p>
              </div>
            </div>
          </GlassCard>
        )}

        {status === 'success' && result && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <SectionShell icon={FileText} title="WHOIS" delay={0}>
                <SectionBody
                  section={result.whois}
                  render={(w) => (
                    <dl className="space-y-1.5 text-sm">
                      {w.registrar && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/40">Registrar</dt>
                          <dd className="text-white/80">{w.registrar}</dd>
                        </div>
                      )}
                      {w.createdDate && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/40">Created</dt>
                          <dd className="text-white/80">{w.createdDate}</dd>
                        </div>
                      )}
                      {w.expiresDate && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/40">Expires</dt>
                          <dd className="text-white/80">{w.expiresDate}</dd>
                        </div>
                      )}
                      {w.nameServers.length > 0 && (
                        <div className="pt-1 text-xs text-white/50">{w.nameServers.join(', ')}</div>
                      )}
                    </dl>
                  )}
                />
              </SectionShell>

              <SectionShell icon={Globe} title="DNS Records" delay={0.05}>
                <SectionBody
                  section={result.dns}
                  render={(d) => (
                    <div className="space-y-1.5 text-sm">
                      {(
                        [
                          ['A', d.a],
                          ['AAAA', d.aaaa],
                          ['MX', d.mx],
                          ['NS', d.ns],
                          ['TXT', d.txt],
                        ] as const
                      ).map(([label, values]) =>
                        values.length > 0 ? (
                          <div key={label} className="flex justify-between gap-3">
                            <dt className="shrink-0 text-white/40">{label}</dt>
                            <dd className="truncate text-right text-white/80">{values.join(', ')}</dd>
                          </div>
                        ) : null,
                      )}
                    </div>
                  )}
                />
              </SectionShell>

              <SectionShell icon={ShieldCheck} title="SSL Certificate" delay={0.1}>
                <SectionBody
                  section={result.ssl}
                  render={(s) => (
                    <div className="space-y-1.5 text-sm">
                      <div className="flex items-center gap-2">
                        {s.valid ? (
                          <Lock className="h-4 w-4 text-emerald-300" />
                        ) : (
                          <LockOpen className="h-4 w-4 text-red-300" />
                        )}
                        <span className="text-white/80">
                          {s.valid ? 'Valid' : s.valid === false ? 'Invalid' : 'Unknown'}
                        </span>
                      </div>
                      {s.issuer && <p className="text-white/50">Issuer: {s.issuer}</p>}
                      {s.validTo && <p className="text-white/50">Expires: {s.validTo}</p>}
                      {s.daysRemaining !== null && <p className="text-white/50">{s.daysRemaining} days remaining</p>}
                    </div>
                  )}
                />
              </SectionShell>

              <SectionShell icon={ShieldCheck} title="Security Headers" delay={0.15}>
                <SectionBody
                  section={result.headers}
                  render={(h) => (
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                      {(
                        [
                          ['HSTS', h.hsts],
                          ['CSP', h.csp],
                          ['X-Content-Type-Options', h.xContentTypeOptions],
                          ['X-Frame-Options', h.xFrameOptions],
                          ['Referrer-Policy', h.referrerPolicy],
                          ['Permissions-Policy', h.permissionsPolicy],
                        ] as const
                      ).map(([label, present]) => (
                        <li key={label} className="flex items-center gap-1.5 text-white/70">
                          {present ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                          ) : (
                            <LockOpen className="h-3.5 w-3.5 shrink-0 text-white/30" />
                          )}
                          <span className="truncate text-xs">{label}</span>
                        </li>
                      ))}
                      {h.grade && <li className="col-span-2 pt-1 text-xs text-white/40">Grade: {h.grade}</li>}
                    </ul>
                  )}
                />
              </SectionShell>
            </div>

            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-white/40 hover:text-pink-300"
            >
              <RefreshCw className="h-3.5 w-3.5" /> new lookup
            </button>
          </>
        )}
      </div>
    </PsyberSurface>
  );
}
