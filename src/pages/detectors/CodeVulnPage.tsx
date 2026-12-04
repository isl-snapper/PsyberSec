import { useMemo, useState } from 'react';
import {
  Bug,
  Code2,
  Cpu,
  History,
  KeyRound,
  ScanLine,
  TerminalSquare,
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

const CODE_SAMPLES = [
  {
    label: 'CWE-89 SQLi',
    code: `def get_user(cursor, username):\n    query = f"SELECT * FROM users WHERE name = '{username}'"\n    cursor.execute(query)\n    return cursor.fetchone()`,
  },
  {
    label: 'CWE-78 CMDi',
    code: `const { exec } = require('child_process');\napp.get('/ping', (req, res) => {\n  exec('ping -c 1 ' + req.query.host, (err, out) => res.send(out));\n});`,
  },
  {
    label: 'CWE-798 Secret',
    code: `const STRIPE_SECRET = "<your-test-secret-key>";\nexport async function charge(amount) {\n  return fetch("https://api.stripe.com/v1/charges", { headers: { Authorization: "Bearer " + STRIPE_SECRET } });\n}`,
  },
];

const CWE_MATRIX = ['CWE-89 SQLi', 'CWE-79 XSS', 'CWE-78 CMDi', 'CWE-798 Secrets', 'CWE-502 Deserial'];

const SINK_RULES = [
  { label: 'Dynamic Exec / Eval', re: /\b(eval|exec|execSync|spawn|system|popen)\s*\(/g },
  { label: 'SQL String Concat', re: /(SELECT|INSERT|UPDATE|DELETE).*(\+|\$\{|f["'])/gi },
  { label: 'DOM XSS Sink', re: /\b(innerHTML|outerHTML|document\.write|dangerouslySetInnerHTML)\b/g },
  { label: 'Hardcoded Secret', re: /(sk_live_|AKIA[0-9A-Z]{16}|api_?key\s*=\s*['"][^'"]+['"])/gi },
];

export function CodeVulnPage() {
  const [content, setContent] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<DetectorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const { provider, modelId } = useDetectorPrefs();

  const lines = useMemo(() => (content ? content.split('\n') : ['']), [content]);

  const sinkTelemetry = useMemo(() => {
    const hits = SINK_RULES.map((rule) => ({
      label: rule.label,
      count: (content.match(rule.re) ?? []).length,
    }));
    const totalSinks = hits.reduce((acc, h) => acc + h.count, 0);
    return { hits, totalSinks };
  }, [content]);

  async function handleScan() {
    if (!content.trim() || !modelId) return;
    setScanning(true);
    setError(null);
    setResult(null);
    try {
      const res = await runDetector('code-vuln', content, provider, modelId);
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
      <PageSweep accentFrom="#22d3ee" accentTo="#8b5cf6" />

      {/* Header Banner */}
      <div className="glitch-in hud-brackets relative overflow-hidden rounded-2xl border border-cyan/25 bg-gradient-to-br from-[#08131d] via-[#070b14] to-[#05050a] p-6">
        <div className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-40" />
        <span className="ghost-watermark pointer-events-none absolute -right-2 -top-5 select-none font-display text-[5.5rem] font-bold leading-none md:text-[8rem]">
          0xCWE
        </span>

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-cyan-soft">
              <Code2 className="h-3.5 w-3.5 text-cyan" />
              <HudText text="AST.CORE // STATIC TAINT & SINK ENGINE" speed={15} />
            </div>
            <h1 className="bg-gradient-to-r from-cyan-300 via-sky-100 to-violet-300 bg-clip-text font-display text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl">
              Code Vulnerability Checker
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/55">
              Trace untrusted sources to dangerous execution sinks and catch syntax or semantic errors. Evaluates OWASP &amp; CWE classes with plain-language remediation.
            </p>
          </div>
          <ModelPicker />
        </div>

        {/* CWE Coverage Matrix + Sample Loaders */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CWE_MATRIX.map((cwe) => (
              <span
                key={cwe}
                className="rounded border border-cyan/20 bg-cyan/[0.06] px-2 py-0.5 font-mono text-[0.6rem] text-cyan-soft/80"
              >
                {cwe}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[0.6rem] uppercase tracking-widest text-white/35">
              Load Sample:
            </span>
            {CODE_SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setContent(s.code);
                  setResult(null);
                  setError(null);
                }}
                className="rounded-lg border border-cyan/30 bg-cyan/10 px-2.5 py-1 font-mono text-[0.64rem] text-cyan-soft transition hover:border-cyan hover:bg-cyan/20 hover:text-white"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Taint-Flow Pipeline Visualizer */}
      <div className="hud-brackets flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-surface/80 px-5 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5 font-mono text-xs">
          <span className="rounded border border-warn/35 bg-warn/10 px-2 py-0.5 text-[0.65rem] text-warn">
            SOURCE [UNTRUSTED]
          </span>
          <svg width="48" height="12" viewBox="0 0 48 12" className="hidden sm:block">
            <line x1="0" y1="6" x2="48" y2="6" stroke="#22d3ee" strokeWidth="1.5" className="synapse-line" />
          </svg>
          <span className="flex items-center gap-1.5 rounded border border-violet/35 bg-violet/10 px-2 py-0.5 text-[0.65rem] text-violet-soft">
            <Cpu className="h-3 w-3" />
            AST PARSER
          </span>
          <svg width="48" height="12" viewBox="0 0 48 12" className="hidden sm:block">
            <line x1="0" y1="6" x2="48" y2="6" stroke="#ec4899" strokeWidth="1.5" className="synapse-line" />
          </svg>
          <span
            className={`rounded border px-2 py-0.5 text-[0.65rem] ${
              sinkTelemetry.totalSinks > 0
                ? 'border-danger/50 bg-danger/15 text-danger-soft'
                : 'border-cyan/35 bg-cyan/10 text-cyan-soft'
            }`}
          >
            SINK [{sinkTelemetry.totalSinks} DETECTED]
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[0.65rem] text-white/40">
          <Bug className="h-3.5 w-3.5 text-cyan" />
          <span>STATIC + LLM HYBRID</span>
        </div>
      </div>

      {/* IDE Workbench + Sink Telemetry */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 8 cols: Cyber IDE Frame */}
        <div className="lg:col-span-8">
          <ScanConsole accent="cyan">
            {/* IDE Window Chrome */}
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2.5">
                <TerminalSquare className="h-4 w-4 text-cyan" />
                <span className="font-mono text-xs text-white/80">taint_probe.src</span>
                <span className="rounded bg-cyan/15 px-1.5 py-0.5 font-mono text-[0.58rem] uppercase text-cyan">
                  {scanning ? 'ANALYZING' : 'UTF-8'}
                </span>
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

            {/* Line-numbered Code Editor */}
            <div className="relative flex overflow-hidden rounded-xl border border-white/10 bg-[#04060c] focus-within:border-cyan/60 focus-within:shadow-[0_0_0_3px_rgba(34,211,238,0.14)]">
              <div
                aria-hidden
                className="select-none border-r border-white/[0.06] bg-white/[0.02] px-3 py-4 text-right font-mono text-xs leading-6 text-white/25"
              >
                {lines.map((_, idx) => (
                  <div key={idx}>{String(idx + 1).padStart(3, '0')}</div>
                ))}
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="// Paste source code snippet for CWE / OWASP inspection…"
                rows={9}
                spellCheck={false}
                className="w-full resize-none bg-transparent p-4 font-mono text-sm leading-6 text-cyan-soft/95 placeholder:text-white/20 outline-none"
              />
              {scanning && <ScanBeamOverlay />}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-4 font-mono text-xs text-white/35">
                <span className="tabular">{lines.length} lines</span>
                <span className="tabular">{content.length} bytes</span>
              </div>
              <Button
                onClick={handleScan}
                loading={scanning}
                disabled={!content.trim() || !modelId}
                icon={<ScanLine className="h-4 w-4" />}
              >
                {scanning ? 'Auditing AST...' : 'Scan code'}
              </Button>
            </div>
          </ScanConsole>
        </div>

        {/* Right 4 cols: Live Sink Radar */}
        <div className="hud-brackets flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#060a14]/90 p-5 backdrop-blur-xl lg:col-span-4">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-cyan-soft">
                <KeyRound className="h-3.5 w-3.5" />
                Live Sink Probe
              </span>
              <span className="tabular font-mono text-xs text-cyan">{sinkTelemetry.totalSinks} hits</span>
            </div>

            <div className="space-y-2.5">
              {sinkTelemetry.hits.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2.5 font-mono text-xs transition ${
                    item.count > 0
                      ? 'border-danger/40 bg-danger/10 text-white'
                      : 'border-white/[0.05] bg-white/[0.02] text-white/50'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`tabular rounded px-1.5 py-0.5 text-[0.65rem] font-semibold ${
                      item.count > 0 ? 'bg-danger/20 text-danger-soft' : 'bg-white/5 text-white/35'
                    }`}
                  >
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-cyan/15 bg-cyan/[0.04] p-3 font-mono text-[0.62rem] leading-relaxed text-cyan-soft/75">
            AST sink probe runs instant regex taint checks locally before deep semantic analysis.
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
                <span className="font-mono text-[0.65rem] uppercase tracking-widest text-cyan/60">
                  STATIC AUDIT COMPLETE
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
          title="No audit yet"
          description="Load a vulnerable sample or paste your own code above to trace potential CWE/OWASP flaws."
        />
      )}
    </div>
  );
}
