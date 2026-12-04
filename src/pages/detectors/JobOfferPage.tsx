import { useMemo, useState } from 'react';
import {
  BadgeDollarSign,
  Briefcase,
  FileWarning,
  History,
  MessageCircleWarning,
  ScanLine,
  ShieldCheck,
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
import { theme } from '@/lib/theme';

const JOB_CASES = [
  {
    label: 'Equipment Check Scam',
    text: 'Remote Data Entry Specialist — $48/hr flexible hours! No experience needed. To start onboarding today, message our HR director on Telegram @hr_fastdesk and deposit the company check to purchase your starter training kit.',
  },
  {
    label: 'Crypto Task Fraud',
    text: 'Earn $300–$800 daily reviewing app listings from home. Must have WhatsApp and a crypto wallet. Small refundable activation deposit required to unlock VIP tasks.',
  },
  {
    label: 'Legit Engineering Role',
    text: 'Senior Frontend Engineer (React/TypeScript) — Full-time remote. Competitive salary ($145k-$170k), health benefits, 401k match. Apply via our careers portal; interviews include a 45-min technical screen and system design chat.',
  },
];

const ADVANCE_FEE_RE = /\b(training kit|starter kit|deposit|wire transfer|gift card|refundable|pay for equipment|company check|activation fee)\b/gi;
const OFF_PLATFORM_RE = /\b(telegram|whatsapp|signal|hangouts|dm me|text only|no interview)\b/gi;
const HYPE_PAY_RE = /(\$\d{2,3}\/hr|\$\d{3,4}\s*daily|no experience needed|guaranteed income|easy money)/gi;

export function JobOfferPage() {
  const [content, setContent] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<DetectorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const { provider, modelId } = useDetectorPrefs();

  const polygraph = useMemo(() => {
    const feeHits = (content.match(ADVANCE_FEE_RE) ?? []).length;
    const offPlatHits = (content.match(OFF_PLATFORM_RE) ?? []).length;
    const hypeHits = (content.match(HYPE_PAY_RE) ?? []).length;
    const stress = Math.min(100, feeHits * 32 + offPlatHits * 25 + hypeHits * 20);
    return { feeHits, offPlatHits, hypeHits, stress };
  }, [content]);

  async function handleScan() {
    if (!content.trim() || !modelId) return;
    setScanning(true);
    setError(null);
    setResult(null);
    try {
      const res = await runDetector('job-offer', content, provider, modelId);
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
      <PageSweep accentFrom="#ec4899" accentTo="#8b5cf6" />

      {/* Header Dossier Banner */}
      <div className="glitch-in hud-brackets relative overflow-hidden rounded-2xl border border-magenta/25 bg-gradient-to-br from-[#190a18] via-[#0e0814] to-[#05050a] p-6">
        <div className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-35" />
        <span className="ghost-watermark pointer-events-none absolute -right-2 -top-5 select-none font-display text-[5.5rem] font-bold leading-none md:text-[8rem]">
          DOSSIER
        </span>

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-magenta-soft">
              <Briefcase className="h-3.5 w-3.5 text-magenta" />
              <HudText text="INTEL.OPS // COUNTER-FRAUD POLYGRAPH" speed={15} />
            </div>
            <h1 className="bg-gradient-to-r from-pink-300 via-fuchsia-100 to-violet-300 bg-clip-text font-display text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl">
              Fake Job Offer Checker
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/55">
              Audit recruiter DMs and job listings for advance-fee traps, fake check scams, and off-platform grooming tactics.
            </p>
          </div>
          <ModelPicker />
        </div>

        {/* Case File Loaders */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
          <span className="font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
            Case Files:
          </span>
          {JOB_CASES.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => {
                setContent(c.text);
                setResult(null);
                setError(null);
              }}
              className="rounded-lg border border-magenta/30 bg-magenta/10 px-2.5 py-1 font-mono text-[0.64rem] text-magenta-soft transition hover:border-magenta hover:bg-magenta/20 hover:text-white"
            >
              # {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Column Polygraph Workbench */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 8 cols: Dossier Input */}
        <div className="lg:col-span-8">
          <ScanConsole accent="magenta">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-3">
                <svg width="46" height="38" viewBox="0 0 56 48">
                  <rect x="4" y="16" width="48" height="28" rx="4" fill="none" stroke="url(#briefGrad)" strokeWidth="2" />
                  <path d="M20 16v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" fill="none" stroke="#ec4899" strokeWidth="2" />
                  <line x1="4" y1="28" x2="52" y2="28" stroke="rgba(236,72,153,0.35)" strokeWidth="1" />
                  <circle cx="28" cy="28" r="3" fill="#ec4899" className="neural-node" />
                  <defs>
                    <linearGradient id="briefGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ec4899" />
                      <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div>
                  <div className="font-mono text-[0.68rem] uppercase tracking-widest text-white/80">
                    Entity &amp; Offer Dossier
                  </div>
                  <div className="font-mono text-[0.6rem] text-white/35">
                    {scanning ? 'RUNNING FRAUD POLYGRAPH...' : 'AWAITING RECRUITER TRANSCRIPT'}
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
                placeholder="Paste the job posting, recruiter email, or freelance contract message here…"
                rows={7}
                className="w-full resize-none rounded-xl border border-white/10 bg-black/40 p-4 text-sm leading-relaxed text-white placeholder:text-white/25 outline-none transition-all focus:border-magenta/60 focus:shadow-[0_0_0_3px_rgba(236,72,153,0.16)]"
              />
              {scanning && <ScanBeamOverlay />}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="tabular font-mono text-xs text-white/35">{content.length} characters</span>
              <Button
                onClick={handleScan}
                loading={scanning}
                disabled={!content.trim() || !modelId}
                icon={<ScanLine className="h-4 w-4" />}
              >
                {scanning ? 'Profiling Offer...' : 'Scan posting'}
              </Button>
            </div>
          </ScanConsole>
        </div>

        {/* Right 4 cols: Fraud Polygraph Panel */}
        <div className="hud-brackets flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#120814]/90 p-5 backdrop-blur-xl lg:col-span-4">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-magenta-soft">
                Fraud Polygraph
              </span>
              <span
                className={`tabular font-mono text-xs font-semibold ${
                  polygraph.stress >= 60
                    ? 'text-danger-soft'
                    : polygraph.stress >= 25
                      ? 'text-warn'
                      : 'text-cyan-soft'
                }`}
              >
                {polygraph.stress}% STRESS
              </span>
            </div>

            {/* Polygraph Waveform SVG */}
            <div className="mb-4 overflow-hidden rounded-xl border border-white/[0.06] bg-void/75 p-3">
              <svg viewBox="0 0 260 54" className="h-12 w-full" preserveAspectRatio="none">
                <line x1="0" y1="27" x2="260" y2="27" stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
                <path
                  d={
                    polygraph.stress > 40
                      ? 'M0 27 L24 27 L32 6 L40 48 L48 8 L56 46 L64 27 L105 27 L113 4 L121 50 L129 10 L137 44 L145 27 L195 27 L203 8 L211 46 L219 14 L227 27 L260 27'
                      : 'M0 27 L40 27 L48 21 L56 33 L64 27 L130 27 L138 22 L146 32 L154 27 L220 27 L228 23 L236 31 L244 27 L260 27'
                  }
                  fill="none"
                  stroke={polygraph.stress > 40 ? theme.danger : theme.magenta}
                  strokeWidth="2"
                  className="synapse-line"
                  style={{ strokeDasharray: '12 4', animationDuration: polygraph.stress > 40 ? '1.1s' : '2.4s' }}
                />
              </svg>
            </div>

            {/* Red-Flag Breakdown */}
            <div className="space-y-2.5">
              <PolyRow
                icon={<FileWarning className="h-3.5 w-3.5 text-danger-soft" />}
                label="Advance-Fee Hooks"
                count={polygraph.feeHits}
              />
              <PolyRow
                icon={<MessageCircleWarning className="h-3.5 w-3.5 text-warn" />}
                label="Off-Platform Pivot"
                count={polygraph.offPlatHits}
              />
              <PolyRow
                icon={<BadgeDollarSign className="h-3.5 w-3.5 text-magenta-soft" />}
                label="Pay Anomaly Signals"
                count={polygraph.hypeHits}
              />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-white/[0.06] pt-3 font-mono text-[0.62rem] text-white/40">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-cyan" />
            <span>Zero recruiter data leaves your device.</span>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={result.riskLevel}>{result.riskLevel}</Badge>
                <span className="rounded border border-magenta/35 bg-magenta/10 px-2.5 py-0.5 font-mono text-[0.62rem] uppercase tracking-widest text-magenta-soft">
                  DOSSIER VERDICT // {result.riskLevel.toUpperCase()}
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
          title="No dossier analyzed"
          description="Select a case file above or paste any recruiter message to run the counter-fraud polygraph."
        />
      )}
    </div>
  );
}

function PolyRow({ icon, label, count }: { icon: React.ReactNode; label: string; count: number }) {
  return (
    <div
      className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs transition ${
        count > 0
          ? 'border-magenta/40 bg-magenta/10 text-white'
          : 'border-white/[0.05] bg-white/[0.02] text-white/50'
      }`}
    >
      <span className="flex items-center gap-2">
        {icon}
        {label}
      </span>
      <span className="tabular font-semibold">{count}</span>
    </div>
  );
}
