import { useCallback, useEffect, useState } from 'react';
import { Gauge, ArrowDownToLine, ArrowUpFromLine, Timer, Waves, AlertTriangle, RefreshCw } from 'lucide-react';
import { PageSweep } from '@/components/primitives/PageSweep';
import { GlassCard } from '@/components/primitives/GlassCard';
import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { PsyberSurface } from '@/components/cyber/PsyberSurface';
import { HudText } from '@/components/cyber/HudText';
import { runSpeedTest, type SpeedTestResult } from '@/lib/wifi-api';

type Status = 'idle' | 'running' | 'success' | 'error';

export function SpeedTestPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<SpeedTestResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isBusy = status === 'running';

  const start = useCallback(async () => {
    if (status === 'running' || status === 'settling') return;
    setStatus('running');
    setResult(null);
    setErrorMessage(null);
    try {
      const data = await runSpeedTest();
      setResult(data);
      setStatus('success');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'The speed test could not be completed.');
      setStatus('error');
    }
  }, [status]);

  const noMeasurements =
    result &&
    result.downloadMbps === null &&
    result.uploadMbps === null &&
    result.pingMs === null &&
    result.jitterMs === null;

  return (
    <PsyberSurface accent="cyan">
      <PageSweep />
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="anim-hud-rise mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300/70">
              <HudText text="// live throughput probe" />
            </p>
            <h1 className="anim-glitch-in mt-2 bg-gradient-to-r from-cyan-300 via-sky-200 to-cyan-400 bg-clip-text text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl uppercase">
              Speed Test
            </h1>
            <p className="mt-2 max-w-xl text-sm text-white/50">
              Runs a real transfer against a public test endpoint and takes several seconds. It
              moves real data, so only run it when you mean to.
            </p>
          </div>
          <Gauge className="h-10 w-10 shrink-0 text-cyan-300/60" aria-hidden="true" />
        </header>

        <div className="mb-10 flex flex-wrap items-center gap-4">
          <Button onClick={start} disabled={isBusy} aria-busy={isBusy}>
            {isBusy ? 'Running…' : status === 'success' ? 'Run again' : 'Start speed test'}
          </Button>
          {status === 'success' && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-white/40">
              <RefreshCw className="h-3.5 w-3.5" /> last run complete
            </span>
          )}
        </div>

        <section className="anim-hud-rise space-y-4" aria-label="Speed test measurements" aria-live="polite">
          <MetricReadout
            featured
            icon={ArrowDownToLine}
            label="Download"
            value={result?.downloadMbps ?? null}
            unit="Mbps"
            running={isBusy}
            idle={status === 'idle'}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <MetricReadout icon={ArrowUpFromLine} label="Upload" value={result?.uploadMbps ?? null} unit="Mbps" running={isBusy} idle={status === 'idle'} />
            <MetricReadout icon={Timer} label="Ping" value={result?.pingMs ?? null} unit="ms" running={isBusy} idle={status === 'idle'} />
            <MetricReadout icon={Waves} label="Jitter" value={result?.jitterMs ?? null} unit="ms" running={isBusy} idle={status === 'idle'} />
          </div>
          <p className="flex items-center justify-center gap-2 pt-1 font-mono text-[10px] uppercase tracking-[0.28em] text-cyan-200/45">
            <span className={`h-1.5 w-1.5 rounded-full ${isBusy ? 'animate-ping bg-cyan-300' : status === 'success' ? 'bg-cyan-300' : 'bg-white/25'}`} />
            {isBusy ? 'Measuring network performance' : status === 'success' ? 'Measurement complete' : 'Awaiting measurement'}
          </p>
        </section>

        {status === 'error' && (
          <GlassCard className="border-red-500/30 bg-red-500/5">
            <div className="flex items-start gap-3 p-5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
              <div>
                <p className="font-semibold text-red-200">Speed test failed</p>
                <p className="mt-1 text-sm text-red-200/70">{errorMessage}</p>
              </div>
            </div>
          </GlassCard>
        )}

        {status === 'success' && result && (
          <div className="anim-hud-rise mt-6 space-y-6">
            {(result.signalPercent !== null || result.correlationNote) && (
              <GlassCard className="border-violet-400/20">
                <div className="space-y-1 p-4">
                  {result.signalPercent !== null && (
                    <p className="text-sm text-white/60">
                      Signal strength at time of test: <span className="font-semibold text-white">{result.signalPercent}%</span>
                    </p>
                  )}
                  {result.correlationNote && <p className="text-sm text-white/60">{result.correlationNote}</p>}
                </div>
              </GlassCard>
            )}

            {noMeasurements && (
              <EmptyState
                icon={AlertTriangle}
                title="No measurements returned"
                description="The test completed but didn't return any recognizable measurement values."
              />
            )}
          </div>
        )}
      </div>
    </PsyberSurface>
  );
}

interface MetricReadoutProps {
  featured?: boolean;
  icon: typeof Gauge;
  label: 'Download' | 'Upload' | 'Ping' | 'Jitter';
  value: number | null;
  unit: string;
  running: boolean;
  idle: boolean;
}

function MetricReadout({ featured = false, icon: Icon, label, value, unit, running, idle }: MetricReadoutProps) {
  const [scramble, setScramble] = useState('');

  useEffect(() => {
    if (!running) return;
    const randomValue = () => `${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}.${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
    setScramble(randomValue());
    // This is decorative telemetry; 8 updates/second stays fluid without
    // forcing four metric cards to rerender 24 times per second.
    const timer = window.setInterval(() => setScramble(randomValue()), 120);
    return () => window.clearInterval(timer);
  }, [running]);

  const displayValue = running ? scramble : value === null ? (idle ? '— — —' : '—') : value.toFixed(2);
  const accent = {
    Download: {
      card: 'border-cyan-400/25 from-cyan-950/35 to-slate-950/70',
      glow: 'rgba(34,211,238,0.28)',
      icon: 'border-cyan-400/40 bg-cyan-400/[0.10] text-cyan-300',
      label: 'text-cyan-300',
      value: 'via-cyan-100 to-cyan-300 drop-shadow-[0_0_22px_rgba(34,211,238,0.5)]',
      unit: 'text-cyan-200/70',
      line: 'from-cyan-400/65',
      status: 'text-cyan-300',
      shadow: 'shadow-cyan-500/10',
      edge: 'from-cyan-400 via-sky-300 to-transparent',
    },
    Upload: {
      card: 'border-fuchsia-400/25 from-fuchsia-950/35 to-slate-950/70',
      glow: 'rgba(236,72,153,0.28)',
      icon: 'border-fuchsia-400/40 bg-fuchsia-400/[0.10] text-fuchsia-300',
      label: 'text-fuchsia-300',
      value: 'via-pink-100 to-fuchsia-300 drop-shadow-[0_0_22px_rgba(236,72,153,0.5)]',
      unit: 'text-fuchsia-200/70',
      line: 'from-fuchsia-400/65',
      status: 'text-fuchsia-300',
      shadow: 'shadow-fuchsia-500/10',
      edge: 'from-fuchsia-400 via-pink-300 to-transparent',
    },
    Ping: {
      card: 'border-violet-400/25 from-violet-950/35 to-slate-950/70',
      glow: 'rgba(139,92,246,0.28)',
      icon: 'border-violet-400/40 bg-violet-400/[0.10] text-violet-300',
      label: 'text-violet-300',
      value: 'via-violet-100 to-violet-300 drop-shadow-[0_0_22px_rgba(139,92,246,0.5)]',
      unit: 'text-violet-200/70',
      line: 'from-violet-400/65',
      status: 'text-violet-300',
      shadow: 'shadow-violet-500/10',
      edge: 'from-violet-400 via-indigo-300 to-transparent',
    },
    Jitter: {
      card: 'border-rose-400/25 from-rose-950/35 to-slate-950/70',
      glow: 'rgba(251,113,133,0.25)',
      icon: 'border-rose-400/40 bg-rose-400/[0.10] text-rose-300',
      label: 'text-rose-300',
      value: 'via-rose-100 to-rose-300 drop-shadow-[0_0_22px_rgba(251,113,133,0.48)]',
      unit: 'text-rose-200/70',
      line: 'from-rose-400/65',
      status: 'text-rose-300',
      shadow: 'shadow-rose-500/10',
      edge: 'from-rose-400 via-fuchsia-300 to-transparent',
    },
  }[label];

  return (
    <GlassCard className={`group relative isolate overflow-hidden border bg-gradient-to-br ${accent.card} via-slate-950/80 shadow-[0_18px_55px_rgba(0,0,0,0.28)] ${accent.shadow} ${featured ? 'min-h-48' : 'min-h-40'}`}>
      <div className="pointer-events-none absolute inset-0 -z-10" style={{ background: `radial-gradient(ellipse at top left, ${accent.glow}, transparent 58%)` }} />
      <div className={`pointer-events-none absolute left-0 right-0 top-0 h-px bg-gradient-to-r ${accent.edge} shadow-[0_0_12px_currentColor]`} />
      <div className={`relative flex h-full flex-col justify-between ${featured ? 'p-6 sm:p-8' : 'p-5'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className={`grid place-items-center rounded-lg border ${accent.icon} ${featured ? 'h-10 w-10' : 'h-9 w-9'}`}>
              <Icon className={featured ? 'h-5 w-5' : 'h-4 w-4'} />
            </span>
            <span className={`font-mono text-xs font-semibold uppercase tracking-[0.24em] ${accent.label}`}>{label}</span>
          </div>
          <span className={`font-mono text-[9px] uppercase tracking-[0.2em] ${running ? accent.status : 'text-white/35'}`}>
            {running ? 'Calculating' : value !== null ? 'Measured' : idle ? 'Ready' : 'No data'}
          </span>
        </div>
        <div className="mt-6 flex items-end gap-3 border-b border-white/10 pb-2">
          <span className={`min-w-0 truncate bg-gradient-to-b from-white ${accent.value} bg-clip-text font-mono font-black tabular-nums leading-none tracking-[-0.07em] text-transparent ${featured ? 'text-6xl sm:text-7xl' : 'text-4xl'}`}>
            {displayValue}
          </span>
          <span className={`mb-1 font-mono text-xs font-bold uppercase tracking-[0.16em] ${accent.unit}`}>{unit}</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div className={`h-px flex-1 bg-gradient-to-r ${accent.line} to-transparent`} />
          <span className="font-mono text-[8px] tracking-[0.25em] text-white/25">PSY // NET</span>
        </div>
      </div>
    </GlassCard>
  );
}
