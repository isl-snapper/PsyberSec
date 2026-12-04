import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  History,
  Link2,
  MessageSquareWarning,
  Radio,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PageSweep } from '@/components/primitives/PageSweep';
import { GlassCard } from '@/components/primitives/GlassCard';
import { Button } from '@/components/primitives/Button';
import { Badge } from '@/components/primitives/Badge';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ScanConsole } from '@/components/detectors/ScanConsole';
import { ScanBeamOverlay } from '@/components/detectors/ScanBeamOverlay';
import { RadialGauge } from '@/components/detectors/RadialGauge';
import { MatchedPatternList } from '@/components/detectors/MatchedPatternList';
import { VerdictConfetti } from '@/components/detectors/VerdictConfetti';
import { ModelPicker } from '@/components/detectors/ModelPicker';
import { HudText } from '@/components/cyber/HudText';
import { useDetectorPrefs } from '@/lib/detector-store';
import { runDetector, type DetectorResult } from '@/lib/detectors-api';

const SAMPLE_MESSAGES = [
  {
    label: 'Bank Suspension Phish',
    text: 'URGENT: Your Chase account has been suspended due to unusual login activity. Verify your identity within 2 hours at http://chase-secure-verify.tk/login or your funds will be frozen.',
  },
  {
    label: 'Crypto Airdrop Trap',
    text: 'Congratulations! Your wallet was selected for the 2,500 USDT Institutional Airdrop. Connect your recovery phrase at https://claim-airdrop-node.xyz to claim immediately.',
  },
  {
    label: 'Legit Delivery Alert',
    text: 'Hi Alex, your package #849201 from Bookshop.org is scheduled to arrive tomorrow between 2:00 PM and 5:00 PM. Track it in your order history.',
  },
];

const URGENCY_RE = /\b(urgent|immediately|suspended|frozen|within \d+ hours?|act now|expire|verify now|limited time)\b/gi;
const CRED_RE = /\b(password|pin|ssn|recovery phrase|seed phrase|verify your identity|login|bank account|otp|2fa)\b/gi;
const URL_RE = /https?:\/\/[^\s]+/gi;

export function ScamMessagePage() {
  const [content, setContent] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<DetectorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const { provider, modelId } = useDetectorPrefs();

  // Live client-side linguistic telemetry while typing
  const telemetry = useMemo(() => {
    const urgencyHits = (content.match(URGENCY_RE) ?? []).length;
    const credHits = (content.match(CRED_RE) ?? []).length;
    const urlHits = (content.match(URL_RE) ?? []).length;
    const exclamations = (content.match(/!/g) ?? []).length;
    const pressure = Math.min(100, urgencyHits * 22 + credHits * 26 + urlHits * 18 + exclamations * 6);
    return { urgencyHits, credHits, urlHits, pressure };
  }, [content]);

  async function handleScan() {
    if (!content.trim() || !modelId) return;
    setScanning(true);
    setError(null);
    setResult(null);
    try {
      const res = await runDetector('scam-message', content, provider, modelId);
      setResult(res);
      setConfettiTrigger((t) => t + 1);
    } catch (e: any) {
      setError(e.message ?? 'Scan failed — check your API key in Settings.');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-6 pb-6">
      <PageSweep accentFrom="#8b5cf6" accentTo="#ec4899" />

      {/* Header Banner */}
      <div className="glitch-in hud-brackets relative overflow-hidden rounded-2xl border border-violet/25 bg-gradient-to-br from-[#110d1e] via-[#090812] to-[#05050a] p-6">
        <div className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-35" />
        <span className="ghost-watermark pointer-events-none absolute -right-3 -top-5 select-none font-display text-[5.5rem] font-bold leading-none md:text-[8rem]">
          INTERCEPT
        </span>

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-violet-soft">
              <Radio className="h-3.5 w-3.5 animate-pulse text-magenta" />
              <HudText text="SIG.INT // LINGUISTIC DECEPTION LAB" speed={15} />
            </div>
            <h1 className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-violet-400 bg-clip-text font-display text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl">
              Scam Message Checker
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/55">
              Intercept SMS, email, or DM payloads. Inspects coercion triggers, spoofed links, and credential harvesting patterns inside your local enclave.
            </p>
          </div>
          <ModelPicker />
        </div>

        {/* Quick-load sample pills */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
            Test Payloads:
          </span>
          {SAMPLE_MESSAGES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setContent(sample.text);
                setResult(null);
                setError(null);
              }}
              className="rounded-lg border border-violet/25 bg-violet/10 px-2.5 py-1 font-mono text-[0.65rem] text-violet-soft transition hover:border-magenta/50 hover:bg-magenta/15 hover:text-white"
            >
              + {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Column Intercept Deck */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 8 cols: Signal Console */}
        <div className="lg:col-span-8">
          <ScanConsole accent="violet">
            {/* Animated Signal Bubble + Carrier Wave */}
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-12 items-center justify-center">
                  <svg width="48" height="36" viewBox="0 0 64 48">
                    <path
                      d="M4 4h56a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H20l-10 10V36H4a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z"
                      fill="none"
                      stroke="url(#bubbleGrad)"
                      strokeWidth="2"
                    />
                    <circle cx="18" cy="20" r="2.2" fill="#8b5cf6" className="neural-node" />
                    <circle cx="32" cy="20" r="2.2" fill="#ec4899" className="neural-node" style={{ animationDelay: '0.3s' }} />
                    <circle cx="46" cy="20" r="2.2" fill="#22d3ee" className="neural-node" style={{ animationDelay: '0.6s' }} />
                    <defs>
                      <linearGradient id="bubbleGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
                <div>
                  <div className="font-mono text-[0.68rem] uppercase tracking-widest text-white/75">
                    Payload Buffer
                  </div>
                  <div className="font-mono text-[0.6rem] text-white/35">
                    {scanning ? 'DECRYPTING LINGUISTIC VECTORS...' : 'READY FOR SIGNAL INGESTION'}
                  </div>
                </div>
              </div>

              {content && (
                <button
                  type="button"
                  onClick={() => {
                    setContent('');
                    setResult(null);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 font-mono text-[0.62rem] text-white/45 transition hover:border-danger/40 hover:text-danger-soft"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>

            <div className="relative">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste the suspicious SMS, email, or DM payload here…"
                rows={6}
                className="w-full resize-none rounded-xl border border-white/10 bg-black/40 p-4 text-sm leading-relaxed text-white placeholder:text-white/25 outline-none transition-all focus:border-violet/60 focus:shadow-[0_0_0_3px_rgba(139,92,246,0.16)]"
              />
              {scanning && <ScanBeamOverlay />}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 font-mono text-xs text-white/35">
                <span className="tabular">{content.length} chars</span>
                <span className="tabular">{content.trim() ? content.trim().split(/\s+/).length : 0} tokens</span>
              </div>
              <Button
                onClick={handleScan}
                loading={scanning}
                disabled={!content.trim() || !modelId}
                icon={<ScanLine className="h-4 w-4" />}
              >
                {scanning ? 'Intercepting...' : 'Scan message'}
              </Button>
            </div>
          </ScanConsole>
        </div>

        {/* Right 4 cols: Real-time Deception Telemetry */}
        <div className="hud-brackets flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#090814]/90 p-5 backdrop-blur-xl lg:col-span-4">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-magenta-soft">
                <Sparkles className="h-3.5 w-3.5" />
                Live Pre-Scan Telemetry
              </span>
              <span className="font-mono text-[0.62rem] text-white/35">LOCAL</span>
            </div>

            {/* Coercion Pressure Gauge */}
            <div className="mb-5 rounded-xl border border-white/[0.06] bg-void/70 p-3.5">
              <div className="mb-1.5 flex items-center justify-between font-mono text-xs">
                <span className="text-white/60">Coercion Pressure</span>
                <span
                  className={`tabular font-semibold ${
                    telemetry.pressure >= 60
                      ? 'text-danger-soft'
                      : telemetry.pressure >= 25
                        ? 'text-warn'
                        : 'text-cyan-soft'
                  }`}
                >
                  {telemetry.pressure}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan via-violet to-magenta transition-all duration-300"
                  style={{ width: `${telemetry.pressure}%` }}
                />
              </div>
            </div>

            {/* Signal Counters */}
            <div className="space-y-2.5">
              <TelemetryRow
                icon={<AlertTriangle className="h-3.5 w-3.5 text-warn" />}
                label="Urgency Triggers"
                value={telemetry.urgencyHits}
                active={telemetry.urgencyHits > 0}
              />
              <TelemetryRow
                icon={<ShieldAlert className="h-3.5 w-3.5 text-danger-soft" />}
                label="Credential Bait"
                value={telemetry.credHits}
                active={telemetry.credHits > 0}
              />
              <TelemetryRow
                icon={<Link2 className="h-3.5 w-3.5 text-cyan" />}
                label="Embedded URLs"
                value={telemetry.urlHits}
                active={telemetry.urlHits > 0}
              />
            </div>
          </div>

          <div className="mt-5 border-t border-white/[0.06] pt-3 font-mono text-[0.62rem] leading-relaxed text-white/35">
            Pre-scan heuristics run 100% in-browser before invoking your selected AI model.
          </div>
        </div>
      </div>

      {error && (
        <p className="glitch-in rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 font-mono text-xs text-danger-soft">
          {error}
        </p>
      )}

      {result && (
        <GlassCard className="glitch-in hud-brackets relative overflow-hidden p-6">
          <VerdictConfetti riskLevel={result.riskLevel} trigger={confettiTrigger} />
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            <div className="flex shrink-0 justify-center">
              <RadialGauge riskLevel={result.riskLevel} />
            </div>
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone={result.riskLevel}>{result.riskLevel}</Badge>
                <span className="font-mono text-[0.65rem] uppercase tracking-widest text-white/40">
                  LINGUISTIC VERDICT SEALED
                </span>
              </div>
              <p className="text-sm leading-relaxed text-white/85">{result.explanation}</p>
              <MatchedPatternList patterns={result.matchedPatterns} />
            </div>
          </div>
        </GlassCard>
      )}

      {!result && !scanning && (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="Awaiting signal payload"
          description="Load a test payload above or paste any suspicious message to run a full linguistic intercept."
        />
      )}
    </div>
  );
}

function TelemetryRow({
  icon,
  label,
  value,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  active: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs transition ${
        active
          ? 'border-magenta/35 bg-magenta/10 text-white'
          : 'border-white/[0.05] bg-white/[0.02] text-white/50'
      }`}
    >
      <span className="flex items-center gap-2">
        {icon}
        {label}
      </span>
      <span className="tabular font-semibold">{value}</span>
    </div>
  );
}
