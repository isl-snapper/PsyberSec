import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  Code2,
  Cpu,
  FileScan,
  Lock,
  MessageSquareWarning,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wifi,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/primitives/Badge';
import { PageSweep } from '@/components/primitives/PageSweep';
import { NeuralField } from '@/components/ambient/NeuralField';
import { EmptyState } from '@/components/primitives/EmptyState';
import { SkeletonRow } from '@/components/primitives/Skeleton';
import { HudText } from '@/components/cyber/HudText';
import { OrbitalThreatRadar } from '@/components/dashboard/OrbitalThreatRadar';
import { LiveInterceptTerminal } from '@/components/dashboard/LiveInterceptTerminal';
import { ThreatWaveformPanel } from '@/components/dashboard/ThreatWaveformPanel';
import { MatrixRainOverlay } from '@/components/dashboard/MatrixRainOverlay';
import type { RiskLevel } from '@/lib/theme';
import { isHostedDeployment } from '@/lib/deployment';

interface HistoryRow {
  id: string;
  hexId: string;
  featureType: string;
  inputSummary: string;
  riskLevel: RiskLevel;
  createdAt: string;
}

const QUICK_ACCESS = [
  {
    to: '/psy/scam-message',
    code: 'MOD-01',
    label: 'Scam Messages',
    sub: 'Phishing & social-eng heuristics',
    stat: '19 scans',
    icon: MessageSquareWarning,
    color: 'from-violet to-magenta',
  },
  {
    to: '/psy/code-vuln',
    code: 'MOD-02',
    label: 'Code Vulns',
    sub: 'AST sink & secret scanner',
    stat: '12 scans',
    icon: Code2,
    color: 'from-cyan to-violet',
  },
  {
    to: '/psy/job-offer',
    code: 'MOD-03',
    label: 'Job Offers',
    sub: 'Advance-fee & recruiter fraud',
    stat: '7 scans',
    icon: Briefcase,
    color: 'from-violet to-cyan',
  },
  {
    to: '/psy/file-safety',
    code: 'MOD-04',
    label: 'File Safety',
    sub: 'Entropy, hash & static X-ray',
    stat: '6 scans',
    icon: FileScan,
    color: 'from-cyan-dim to-violet',
  },
  {
    to: '/psy/wifi-safety',
    code: 'MOD-05',
    label: 'Wi-Fi Safety',
    sub: 'ARP, DNS & rogue AP probe',
    stat: '3 scans',
    icon: Wifi,
    color: 'from-magenta-dim to-cyan',
  },
];

const TELEMETRY_STATS = [
  { label: 'Scans Executed', value: '47', delta: '+12%', icon: Radar, accent: 'text-cyan' },
  { label: 'Critical Flags', value: '6', delta: 'QUARANTINED', icon: ShieldAlert, accent: 'text-danger-soft' },
  { label: 'Active Engines', value: '5/5', delta: 'ARMED', icon: Cpu, accent: 'text-violet-soft' },
  { label: 'Model Confidence', value: '99.4%', delta: 'LOCAL', icon: Sparkles, accent: 'text-magenta-soft' },
];

const DASHBOARD_OPENING_STYLES = `
  @keyframes dash-boot-in {
    0% { opacity: 0; transform: translateY(14px) scale(0.985); filter: brightness(1.5); }
    65% { opacity: 1; filter: brightness(1.18); }
    100% { opacity: 1; transform: translateY(0) scale(1); filter: brightness(1); }
  }
  @keyframes dash-decrypt-in {
    0% { opacity: 0; clip-path: inset(0 0 100% 0); filter: blur(7px) drop-shadow(0 0 14px rgba(34,211,238,0.9)); }
    55% { opacity: 1; clip-path: inset(0); filter: blur(0) drop-shadow(0 0 12px rgba(34,211,238,0.75)); }
    100% { opacity: 1; clip-path: inset(0); filter: blur(0) drop-shadow(0 0 0 transparent); }
  }
  @keyframes dash-radar-lock {
    0% { opacity: 0; transform: scale(0.78) rotate(-12deg); filter: blur(8px) saturate(1.8); }
    65% { opacity: 1; transform: scale(1.025) rotate(2deg); filter: blur(0) saturate(1.4) drop-shadow(0 0 16px rgba(34,211,238,0.55)); }
    100% { opacity: 1; transform: scale(1) rotate(0); filter: none; }
  }
  @keyframes dash-signal-in {
    0% { opacity: 0; clip-path: inset(0 100% 0 0); filter: drop-shadow(0 0 9px rgba(34,211,238,0.85)); }
    70% { opacity: 1; clip-path: inset(0); filter: drop-shadow(0 0 6px rgba(34,211,238,0.55)); }
    100% { opacity: 1; clip-path: inset(0); filter: none; }
  }
  .dash-boot-in { animation: dash-boot-in 720ms cubic-bezier(0.2,0.8,0.2,1) 120ms both; }
  .dash-decrypt-in { animation: dash-decrypt-in 850ms cubic-bezier(0.18,0.8,0.25,1) 260ms both; }
  .dash-radar-lock { animation: dash-radar-lock 780ms cubic-bezier(0.18,0.8,0.25,1) 420ms both; }
  .dash-signal-in { animation: dash-signal-in 620ms cubic-bezier(0.18,0.8,0.25,1) var(--dash-delay, 0ms) both; }
  @media (prefers-reduced-motion: reduce) {
    .dash-boot-in, .dash-decrypt-in, .dash-radar-lock, .dash-signal-in { animation: none !important; }
  }
`;

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [sweeping, setSweeping] = useState(false);
  const [threatsCount, setThreatsCount] = useState(0);
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [clock, setClock] = useState(() => new Date().toISOString().slice(11, 19));

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toISOString().slice(11, 19));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setHistory([
        {
          id: '1',
          hexId: '0x7F1A',
          featureType: 'scam_message',
          inputSummary: '"Your account has been suspended, verify now..."',
          riskLevel: 'dangerous',
          createdAt: '2026-11-27T10:12:00Z',
        },
        {
          id: '2',
          hexId: '0x4B02',
          featureType: 'code_vuln',
          inputSummary: 'app.py — SQL query builder function',
          riskLevel: 'suspicious',
          createdAt: '2026-11-27T09:40:00Z',
        },
        {
          id: '3',
          hexId: '0xD04F',
          featureType: 'job_offer',
          inputSummary: 'Remote data entry — $45/hr, pay for training kit',
          riskLevel: 'dangerous',
          createdAt: '2026-11-26T18:02:00Z',
        },
        {
          id: '4',
          hexId: '0x9C11',
          featureType: 'file_safety',
          inputSummary: 'invoice_Q4.pdf',
          riskLevel: 'safe',
          createdAt: '2026-11-26T14:15:00Z',
        },
      ]);
      setLoading(false);
    }, 650);
    return () => clearTimeout(timer);
  }, []);

  // Dramatic count-up for hero number once loaded
  useEffect(() => {
    if (loading) return;
    const target = 14;
    let current = 0;
    const step = setInterval(() => {
      current += 1;
      setThreatsCount(current);
      if (current >= target) clearInterval(step);
    }, 35);
    return () => clearInterval(step);
  }, [loading]);

  const triggerSweep = () => {
    if (sweeping) return;
    setSweeping(true);
    setTimeout(() => setSweeping(false), 2400);
  };

  const filteredHistory =
    riskFilter === 'all' ? history : history.filter((row) => row.riskLevel === riskFilter);

  return (
    <div className="space-y-7 pb-6">
      <PageSweep accentFrom="#8b5cf6" accentTo="#22d3ee" />
      <style>{DASHBOARD_OPENING_STYLES}</style>

      {isHostedDeployment && (
        <section className="rounded-xl border border-cyan/25 bg-cyan/[0.06] p-4 text-sm text-white/75">
          <h2 className="mb-1 font-semibold text-cyan-soft">Run PsyberSec locally</h2>
          <p>
            Install the repository and run the frontend and backend on localhost to use Wi-Fi Safety
            and Speed Test on your own connection. The local backend also keeps vault decryption on
            your machine. The hosted vault sends your master password to Railway for decryption.
          </p>
          <a className="mt-2 inline-block text-cyan-soft underline" href="https://github.com/isl-snapper/PsyberSec/blob/main/SETUP.md">
            View local setup instructions
          </a>
        </section>
      )}

      {/* Top Tactical HUD Status Strip */}
      <div className="glitch-in flex flex-wrap items-center justify-between gap-3 py-2.5">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan" />
          </span>
          <HudText
            text="SYS.CORE // NEURAL SENTINEL COMMAND — ZERO-TRUST LOCAL ENCLAVE"
            speed={14}
            className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-cyan/90"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[0.65rem] uppercase tracking-wider">
          <span className="hidden items-center gap-1.5 text-white/45 sm:inline-flex">
            <Lock className="h-3 w-3 text-violet-soft" />
            AES-256-GCM
          </span>
          <span className="tabular text-white/60">
            UTC {clock}
          </span>
          <button
            type="button"
            onClick={triggerSweep}
            className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] font-semibold uppercase tracking-widest text-cyan transition hover:text-cyan-soft hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]"
          >
            <Zap className={`h-3 w-3 ${sweeping ? 'animate-spin text-magenta' : ''}`} />
            {sweeping ? 'Sweeping...' : 'Enclave Sweep'}
          </button>
        </div>
      </div>

      {/* EPIC HERO COMMAND NEXUS */}
      <section className="relative py-6 md:py-8">
        {/* Layered ambient cyber backdrops */}
        <div className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute inset-0 opacity-45">
          <NeuralField density={34} />
        </div>
        <MatrixRainOverlay />

        {/* Horizontal laser sweep bar */}
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-transparent via-cyan/10 to-transparent ${
            sweeping ? 'laser-sweep-x' : 'opacity-0'
          }`}
        />

        {/* Giant Ghost Watermark */}
        <span className="ghost-watermark pointer-events-none absolute -right-4 -top-6 select-none font-display text-[6.5rem] font-bold leading-none tracking-tighter md:text-[10.5rem]">
          SENTINEL
        </span>

        <div className="dash-boot-in relative z-10 grid items-center gap-8 lg:grid-cols-12">
          {/* Left 7 cols: Scale-dominant Hero Metric & Telemetry */}
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/[0.07] px-3 py-1 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan-soft">
              <Activity className="h-3.5 w-3.5 text-cyan" />
              Threats Neutralized · Rolling 7D
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <div className="dash-decrypt-in tabular shimmer-text font-display text-7xl font-bold leading-none tracking-tight sm:text-8xl">
                {loading ? '···' : String(threatsCount).padStart(2, '0')}
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded bg-magenta/15 px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-widest text-magenta-soft">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-magenta" />
                  {isHostedDeployment ? 'Hosted mode' : 'Local mode'}
                </span>
                <p className="font-mono text-xs text-white/40">{isHostedDeployment ? 'Remote API connected' : 'Local backend configured'}</p>
              </div>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
              {isHostedDeployment
                ? 'Analyze scam messages, code, job offers, and files with the hosted PsyberSec tools.'
                : 'Analyze scam messages, code, job offers, and files, and inspect your computer’s Wi-Fi through the local backend.'}
            </p>

            {/* 4-cell Cyberpunk Telemetry Strip */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {TELEMETRY_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="group p-2 transition"
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <Icon className={`h-3.5 w-3.5 ${stat.accent}`} />
                      <span className="font-mono text-[0.58rem] uppercase tracking-wider text-white/35">
                        {stat.delta}
                      </span>
                    </div>
                    <div className="tabular font-display text-2xl font-bold text-white">
                      {stat.value}
                    </div>
                    <div className="mt-0.5 font-mono text-[0.6rem] uppercase tracking-wider text-white/40">
                      {stat.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 cols: Orbital Threat Radar */}
          <div className="dash-radar-lock flex justify-center lg:col-span-5 lg:justify-end">
            <OrbitalThreatRadar
              integrity={sweeping ? 99.9 : 98.4}
              scanning={sweeping}
              threatsNeutralized={loading ? 14 : threatsCount}
            />
          </div>
        </div>
      </section>

      {/* MID-SECTION: LIVE TERMINAL + NEURAL WAVEFORM */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="dash-signal-in lg:col-span-7" style={{ '--dash-delay': '520ms' } as CSSProperties}>
          <LiveInterceptTerminal />
        </div>
        <div className="dash-signal-in lg:col-span-5" style={{ '--dash-delay': '680ms' } as CSSProperties}>
          <ThreatWaveformPanel />
        </div>
      </section>

      {/* TACTICAL MODULE LAUNCHPAD */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-sm bg-violet" />
            <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-white/70">
              Defense Modules // Direct Launch
            </h2>
          </div>
          <div className="flex items-center gap-2 font-mono text-[0.65rem] text-white/40">
            <Link to="/psy/recon" className="transition hover:text-cyan">
              RECON →
            </Link>
            <Link to="/psy/vault" className="transition hover:text-violet-soft">
              VAULT →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_ACCESS.filter(({ to }) => !isHostedDeployment || to !== '/psy/wifi-safety').map(({ to, code, label, sub, stat, icon: Icon, color }, i) => (
            <Link
              key={to}
              to={to}
              className="dash-signal-in group relative p-3 transition-all duration-300 hover:-translate-y-0.5"
              style={{ animationDelay: `${Math.min(i * 75 + 780, 1080)}ms` }}
            >
              {/* Top module header */}
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[0.6rem] tracking-widest text-white/35">
                  {code}
                </span>
                <span className="flex items-center gap-1 font-mono text-[0.58rem] uppercase text-cyan/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
                  ARMED
                </span>
              </div>

              <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${color} shadow-[0_0_20px_-4px_rgba(139,92,246,0.65)] transition-transform duration-300 group-hover:scale-110`}>
                <Icon className="h-5 w-5 text-void" strokeWidth={2.25} />
              </div>

              <p className="font-display text-sm font-semibold text-white/95">{label}</p>
              <p className="mt-0.5 text-xs text-white/45">{sub}</p>

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2 font-mono text-[0.62rem] text-white/35">
                <span>{stat}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-white/25 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* RECENT INTERCEPTS LOG */}
      <div className="py-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-base font-semibold text-white/95">
              Recent Intercepts
            </h2>
            <Badge tone="violet">live</Badge>
          </div>

          {/* Risk level filter pills */}
          <div className="flex items-center gap-1.5 font-mono text-[0.64rem] uppercase">
            {(['all', 'dangerous', 'suspicious', 'safe'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setRiskFilter(level)}
                className={`px-2.5 py-1 transition ${
                  riskFilter === level
                    ? 'text-cyan'
                    : 'text-white/45 hover:text-white/80'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : filteredHistory.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" />}
            title="No matching intercepts"
            description="Run your first check from any module in the sidebar — results will stream here in real time."
          />
        ) : (
          <div className="space-y-1.5">
            {filteredHistory.map((row, i) => (
              <div
                key={row.id}
                className="dash-signal-in group flex items-center gap-4 py-3 transition-colors"
                style={{ animationDelay: `${Math.min(i * 55 + 1200, 1500)}ms` }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                  <FeatureIcon type={row.featureType} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[0.65rem] text-violet-soft/80">
                      {row.hexId}
                    </span>
                    <p className="truncate text-sm text-white/90">{row.inputSummary}</p>
                  </div>
                  <p className="font-mono text-[0.68rem] text-white/35">
                    {new Date(row.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge tone={row.riskLevel}>{row.riskLevel}</Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FeatureIcon({ type }: { type: string }) {
  const map: Record<string, React.ReactNode> = {
    scam_message: <MessageSquareWarning className="h-4 w-4 text-magenta-soft" />,
    code_vuln: <Code2 className="h-4 w-4 text-cyan-soft" />,
    job_offer: <Briefcase className="h-4 w-4 text-violet-soft" />,
    file_safety: <FileScan className="h-4 w-4 text-cyan-soft" />,
  };
  return <>{map[type] ?? <ShieldCheck className="h-4 w-4 text-white/50" />}</>;
}
