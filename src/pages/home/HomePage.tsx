import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Code2,
  Cpu,
  FileScan,
  Gauge,
  Globe,
  ImageOff,
  KeyRound,
  Lock,
  Loader2,
  MessageSquareWarning,
  Radar,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wifi,
} from 'lucide-react';
import { DotMatrixCanvas } from '@/components/canvas/DotMatrixCanvas';
import { PageSweep } from '@/components/primitives/PageSweep';
import { PsyberLogo } from '@/components/cyber/PsyberLogo';
import { apiFetchPublic } from '@/lib/api-client';

const THREAT_TELEMETRY = [
  {
    value: '3.4B+',
    label: 'Phishing Payloads / Day',
    sub: 'INTERCEPTED BY MOD-01',
    accent: 'text-red-400',
    border: 'border-red-500/25',
  },
  {
    value: '< 12ms',
    label: 'AST Sink & Secret Trace',
    sub: 'LOCAL ENGINE MOD-02',
    accent: 'text-cyan',
    border: 'border-cyan/25',
  },
  {
    value: '100%',
    label: 'EXIF & GPS Scrubbing',
    sub: 'FORENSIC CLEANER MOD-05',
    accent: 'text-violet-soft',
    border: 'border-violet/25',
  },
  {
    value: '256-BIT',
    label: 'Zero-Knowledge Vault',
    sub: 'XCHACHA20-POLY1305 MOD-09',
    accent: 'text-magenta-soft',
    border: 'border-magenta/25',
  },
  {
    value: 'SESSION',
    label: 'Non-Persistent Browsing',
    sub: 'PSYBERSEC SECURE BROWSER',
    accent: 'text-cyan',
    border: 'border-cyan/25',
  },
];

const ADVERSARY_VS_DEFENSE = [
  {
    code: 'VEC-01',
    threatTitle: 'Spear-Phishing & Clone Portals',
    threatDesc:
      'Attackers spoof bank domains, mimic executives, and weaponize fake job offers to harvest credentials or extract advance fees within seconds of a single click.',
    defenseCode: 'MOD-01 · MOD-03',
    defenseTitle: 'Intent & Heuristic Interception',
    defenseDesc:
      'PsyberSec dissects linguistic urgency, domain age anomalies, and recruiter fraud signatures—exposing social engineering before you reply or click.',
    to: '/psy/scam-message',
  },
  {
    code: 'VEC-02',
    threatTitle: 'Trojanized Files & Leaked Secrets',
    threatDesc:
      'A single compromised dependency, disguised executable, or accidental API key commit can hand attackers full shell access and drain cloud infrastructure.',
    defenseCode: 'MOD-02 · MOD-04',
    defenseTitle: 'AST Sink Tracing & Binary X-Ray',
    defenseDesc:
      'Static AST analysis hunts SQLi, XSS, and hardcoded secrets across codebases, while entropy & hash X-ray quarantines suspicious binaries before execution.',
    to: '/psy/code-vuln',
  },
  {
    code: 'VEC-03',
    threatTitle: 'Evil-Twin Wi-Fi & Metadata Doxxing',
    threatDesc:
      'Rogue access points intercept unencrypted traffic via ARP/DNS poisoning, while every raw photo you share leaks GPS coordinates and hardware serials.',
    defenseCode: 'MOD-05 · MOD-06 · MOD-08',
    defenseTitle: 'Forensic Scrub & Network Probe',
    defenseDesc:
      'Strip hidden EXIF/device fingerprints from media, probe active Wi-Fi links for rogue APs, and run WHOIS/DNS recon to map external exposure.',
    to: '/psy/wifi-safety',
  },
  {
    code: 'VEC-04',
    threatTitle: 'Credential Stuffing & Breach Dumps',
    threatDesc:
      'Automated botnets replay leaked password pairs across thousands of endpoints, turning one breached forum account into total identity takeover.',
    defenseCode: 'MOD-09',
    defenseTitle: 'Zero-Knowledge Encrypted Vault',
    defenseDesc:
      'Store credentials and TOTP tokens behind client-side encryption. Your master key never leaves your browser; attackers get nothing but ciphertext.',
    to: '/psy/vault',
  },
  {
    code: 'VEC-05',
    threatTitle: 'Malicious Domains & Silent Tracking',
    threatDesc:
      'Lookalike domains, malware hosts, invasive trackers, and weak site security can turn an ordinary browsing session into an exposure.',
    defenseCode: 'PSYBERSEC BROWSER',
    defenseTitle: 'Private Session & On-Demand Site Checks',
    defenseDesc:
      'Use session-only browsing, cookies blocked by default, configurable encrypted DNS with malware filtering, and site reports for hostnames, TLS certificates, and security headers.',
    to: '/browser',
  },
];

type DocCategory = 'all' | 'detection' | 'network' | 'identity';

const MODULE_DOCS = [
  {
    code: 'MOD-01',
    category: 'detection' as const,
    name: 'Scam Message Scanner',
    to: '/psy/scam-message',
    icon: MessageSquareWarning,
    accent: 'text-violet-soft',
    summary:
      'Analyzes SMS, emails, and DMs for phishing lures, spoofed sender patterns, and psychological manipulation.',
    specs: ['NLP urgency scoring', 'URL & domain spoofing flags', 'Risk verdict breakdown'],
  },
  {
    code: 'MOD-02',
    category: 'detection' as const,
    name: 'Code Vulnerability Scanner',
    to: '/psy/code-vuln',
    icon: Code2,
    accent: 'text-cyan',
    summary:
      'Inspects source snippets and files for injection sinks, unsafe deserialization, and exposed API credentials.',
    specs: ['AST sink & taint patterns', 'Hardcoded secret detection', 'Remediation guidance'],
  },
  {
    code: 'MOD-03',
    category: 'detection' as const,
    name: 'Offer Scanner',
    to: '/psy/job-offer',
    icon: Briefcase,
    accent: 'text-magenta-soft',
    summary:
      'Evaluates job offers and contract proposals for advance-fee scams, fake recruiter domains, and check-fraud scripts.',
    specs: ['Recruiter domain check', 'Compensation anomaly flags', 'Fraud pattern matching'],
  },
  {
    code: 'MOD-04',
    category: 'network' as const,
    name: 'File Safety X-Ray',
    to: '/psy/file-safety',
    icon: FileScan,
    accent: 'text-cyan',
    summary:
      'Performs static inspection on uploaded files—computing cryptographic hashes, Shannon entropy, and extension spoofing checks.',
    specs: ['SHA-256 fingerprint', 'Entropy packer detection', 'MIME vs extension verify'],
  },
  {
    code: 'MOD-05',
    category: 'network' as const,
    name: 'Metadata Cleaner',
    to: '/psy/metadata-cleaner',
    icon: ImageOff,
    accent: 'text-violet-soft',
    summary:
      'Strips EXIF GPS coordinates, camera serials, software tags, and author metadata from images before you publish them.',
    specs: ['GPS & timestamp removal', 'ExifTool deep sanitization', 'Zero-trace export'],
  },
  {
    code: 'MOD-06',
    category: 'network' as const,
    name: 'Wi-Fi Safety Probe',
    to: '/psy/wifi-safety',
    icon: Wifi,
    accent: 'text-red-400',
    summary:
      'Audits your active wireless connection for weak encryption, DNS tampering, captive-portal traps, and rogue AP indicators.',
    specs: ['Encryption posture audit', 'DNS integrity check', 'MITM risk scoring'],
  },
  {
    code: 'MOD-07',
    category: 'network' as const,
    name: 'Speed & Latency Test',
    to: '/psy/speed-test',
    icon: Gauge,
    accent: 'text-cyan',
    summary:
      'Benchmarks downlink, uplink, and jitter to spot unexpected throttling or proxy routing anomalies on untrusted networks.',
    specs: ['Real-time throughput curve', 'Jitter & ping telemetry', 'Baseline comparison'],
  },
  {
    code: 'MOD-08',
    category: 'network' as const,
    name: 'Recon Tool',
    to: '/psy/recon',
    icon: Radar,
    accent: 'text-violet-soft',
    summary:
      'Queries WHOIS records, DNS topology, and domain registration signals to verify whether an external host is legitimate.',
    specs: ['WHOIS & registrar lookup', 'DNS record enumeration', 'Domain age verification'],
  },
  {
    code: 'MOD-09',
    category: 'identity' as const,
    name: 'Password Vault',
    to: '/psy/vault',
    icon: KeyRound,
    accent: 'text-magenta-soft',
    summary:
      'End-to-end encrypted credential store with TOTP authenticator support and high-entropy passphrase generation.',
    specs: ['Client-side encryption', 'Built-in 2FA / TOTP', 'Zero-knowledge storage'],
  },
];

const OPERATOR_GUIDES = [
  {
    step: 'STEP_01',
    title: 'Configure Keys & Workspace',
    body: 'Open Settings in the top navigation bar to register your AI/scanning provider keys and customize the PsyberSec workspace theme and animated canvas.',
    link: { to: '/settings', label: 'Open Settings' },
  },
  {
    step: 'STEP_02',
    title: 'Enter the PsyberSec Workspace',
    body: 'Select PSYBERSEC in the top navigation bar to reach the hardened login gate. Sign in with your operator account or launch a temporary Guest session.',
    link: { to: '/psy', label: 'Launch PsyberSec' },
  },
  {
    step: 'STEP_03',
    title: 'Intercept & Sanitize Threats',
    body: 'Feed suspicious messages, code snippets, files, or domains into the dedicated modules. Every verdict surfaces risk severity and actionable remediation.',
    link: { to: '/psy/scam-message', label: 'Run a Scan' },
  },
  {
    step: 'STEP_04',
    title: 'Lock Down Credentials',
    body: 'Move reused or exposed passwords into the encrypted Password Vault and enable TOTP codes so a single leaked database never compromises your perimeter.',
    link: { to: '/psy/vault', label: 'Open Vault' },
  },
  {
    step: 'STEP_05',
    title: 'Browse in a Private Session',
    body: 'Open the PsyberSec Browser for tab based browsing that does not save history or cookies to disk. Review cookie controls, choose encrypted DNS and malware filtering, and inspect site security headers and certificates.',
    link: { to: '/browser', label: 'Launch Browser' },
  },
];

export function HomePage() {
  const [docFilter, setDocFilter] = useState<DocCategory>('all');
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState('');
  const [assistantError, setAssistantError] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);

  const visibleModules =
    docFilter === 'all'
      ? MODULE_DOCS
      : MODULE_DOCS.filter((m) => m.category === docFilter);

  return (
    <div className="scanlines grain relative min-h-[calc(100vh-3.5rem)] overflow-x-hidden bg-[var(--void)]">
      {/* Interactive Dot Matrix background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <DotMatrixCanvas theme="dark" />
      </div>

      {/* Ambient crimson + violet radial atmosphere */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 18% 12%, rgba(239,68,68,0.09), transparent 70%), radial-gradient(ellipse 55% 45% at 82% 22%, rgba(139,92,246,0.11), transparent 70%), radial-gradient(ellipse 50% 40% at 50% 85%, rgba(34,211,238,0.06), transparent 70%)',
        }}
      />

      <PageSweep accentFrom="#ef4444" accentTo="#22d3ee" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-8 sm:pt-16">
        {/* ── HERO: FEAR FIRST, OVERWHELMING COUNTERMEASURE SECOND ──────── */}
        <section className="relative">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/[0.07] px-3.5 py-1.5 backdrop-blur-sm">
            <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
            <span className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-red-300/90">
              Threat Landscape · Unfiltered
            </span>
          </div>

          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <h1 className="font-display text-4xl font-black leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
                They only need{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #ef4444 0%, #f87171 55%, #ec4899 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  one slip.
                </span>
                <br />
                We close{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #a78bfa 0%, #22d3ee 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  every door.
                </span>
              </h1>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/psy"
                  className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-xl px-6 py-3.5 font-display text-sm font-bold text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  style={{
                    background: 'linear-gradient(135deg, #7c1c1c 0%, #6d28d9 52%, #0e7490 100%)',
                    boxShadow:
                      '0 0 0 1px rgba(239,68,68,0.35), 0 10px 35px -6px rgba(139,92,246,0.45)',
                  }}
                >
                  <ShieldAlert className="h-4 w-4 text-red-200" />
                  <span>Enter PsyberSec Console</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>

                <Link
                  to="/browser"
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/[0.06] px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-cyan backdrop-blur-sm transition-all hover:border-cyan/60 hover:bg-cyan/[0.12] hover:text-white"
                >
                  <Globe className="h-4 w-4" />
                  <span>Open Secure Browser</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>

                <a
                  href="#documentation"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-white/75 backdrop-blur-sm transition-all hover:border-cyan/40 hover:bg-cyan/[0.06] hover:text-white"
                >
                  <BookOpen className="h-4 w-4 text-cyan" />
                  <span>Read Documentation</span>
                </a>
              </div>
            </div>

            {/* Right: Intimidating tactical briefing card */}
            <div className="hud-brackets glass-panel relative overflow-hidden rounded-2xl p-6">
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-0.5"
                style={{
                  background: 'linear-gradient(90deg, transparent, #ef4444, #8b5cf6, #22d3ee, transparent)',
                }}
              />
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 bg-[#0a0310]">
                    <PsyberLogo className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-red-400">
                      Live Threat Brief
                    </p>
                    <p className="font-display text-sm font-semibold text-white">
                      Countermeasure Grid
                    </p>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-0.5 font-mono text-[0.6rem] uppercase tracking-wider text-cyan">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan" />
                  Armed
                </span>
              </div>

              <div className="mt-4 space-y-3 font-mono text-xs">
                {[
                  { tag: 'RECON', msg: 'WHOIS & DNS anomaly probes ready', color: 'text-cyan' },
                  { tag: 'X-RAY', msg: 'Static binary & entropy quarantine active', color: 'text-violet-soft' },
                  { tag: 'SCRUB', msg: 'EXIF GPS & device tag stripper armed', color: 'text-magenta-soft' },
                  { tag: 'VAULT', msg: 'Zero-knowledge client encryption locked', color: 'text-red-400' },
                  { tag: 'BROWSER', msg: 'Session-only browsing · encrypted DNS options', color: 'text-cyan' },
                ].map((line) => (
                  <div
                    key={line.tag}
                    className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/40 px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-white/75">
                      <Terminal className={`h-3.5 w-3.5 ${line.color}`} />
                      {line.msg}
                    </span>
                    <span className={`text-[0.6rem] tracking-widest ${line.color}`}>
                      [{line.tag}]
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[0.62rem] uppercase tracking-widest text-white/35">
                <span>9 Security Tools + Browser</span>
                <span className="text-red-400/80">Session Privacy Ready</span>
              </div>
            </div>
          </div>


          <div className="mt-12">
            <form
              className="glass-panel relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-violet/30 bg-[#090812]/90 p-5 shadow-[0_20px_70px_-30px_rgba(139,92,246,0.65)] backdrop-blur-xl sm:p-7"
              onSubmit={async (event) => {
                event.preventDefault();
                const prompt = assistantPrompt.trim();
                if (!prompt || assistantLoading) return;
                setAssistantLoading(true);
                setAssistantAnswer('');
                setAssistantError('');
                try {
                  const result = await apiFetchPublic<{ answer: string; provider: string; model: string }>('/providers/ask', {
                    method: 'POST',
                    body: JSON.stringify({ prompt }),
                  });
                  setAssistantAnswer(result.answer);
                } catch (error) {
                    setAssistantError(
                      error instanceof TypeError
                        ? 'Could not reach the PsyberSec API. Make sure the backend is running and VITE_API_BASE_URL points to it.'
                        : error instanceof Error
                          ? error.message
                          : 'The assistant could not answer right now.',
                    );
                } finally {
                  setAssistantLoading(false);
                }
              }}
            >
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan/70 to-transparent" />
              <label htmlFor="psybersec-assistant-prompt" className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan/25 bg-cyan/[0.07] shadow-[0_0_25px_-10px_rgba(34,211,238,0.8)]">
                  <Sparkles className="h-5 w-5 text-cyan" />
                </span>
                <span>
                  <span className="block font-display text-lg font-bold tracking-tight text-white sm:text-xl">Chat with PsyberSec AI</span>
                  <span className="mt-0.5 block font-mono text-[0.62rem] uppercase tracking-[0.16em] text-white/40">Cybersecurity, your tools, settings, and browser</span>
                </span>
              </label>
              <div className="rounded-2xl border border-white/[0.09] bg-black/30 p-2 transition-colors focus-within:border-violet/45 focus-within:ring-2 focus-within:ring-violet/10 sm:p-3">
                <textarea
                  id="psybersec-assistant-prompt"
                  value={assistantPrompt}
                  onChange={(event) => setAssistantPrompt(event.target.value)}
                  maxLength={4000}
                  rows={3}
                  placeholder="Ask about staying safe online or getting more from PsyberSec…"
                  className="min-h-24 w-full resize-y bg-transparent px-3 py-2 text-base leading-relaxed text-white outline-none placeholder:text-white/30 sm:px-4"
                />
                <div className="flex flex-col gap-3 border-t border-white/[0.07] px-2 pt-3 sm:flex-row sm:items-center sm:justify-between sm:px-3">
                  <p className="font-mono text-[0.62rem] leading-relaxed text-white/35">PsyberSec brings powerful security tools together in one place. Ask the AI to explain features or share practical defensive guidance.</p>
                  <button
                    type="submit"
                    disabled={!assistantPrompt.trim() || assistantLoading}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan/30 bg-gradient-to-r from-violet/35 to-cyan/20 px-5 py-3 font-mono text-xs uppercase tracking-wider text-white shadow-[0_8px_30px_-16px_rgba(34,211,238,0.8)] transition-all hover:border-cyan/60 hover:shadow-[0_0_26px_-8px_rgba(34,211,238,0.75)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {assistantLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {assistantLoading ? 'Thinking' : 'Send'}
                  </button>
                </div>
              </div>
              {assistantError && (
                <div role="alert" className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-sm leading-relaxed text-amber-100/85">
                    {assistantError}
                </div>
              )}
              {assistantAnswer && (
                <div aria-live="polite" className="mt-4 rounded-xl border border-cyan/20 bg-cyan/[0.045] px-4 py-4 text-sm leading-relaxed text-white/80">
                  <p className="mb-2 flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-wider text-cyan"><Sparkles className="h-3 w-3" /> PsyberSec Assistant</p>
                  <p className="whitespace-pre-wrap">{assistantAnswer}</p>
                </div>
              )}
            </form>
            <p className="mx-auto mt-5 max-w-3xl text-center text-sm leading-relaxed text-white/50 sm:text-base">
              Automated phishing kits, trojanized payloads, rogue Wi-Fi interceptors, and credential harvesters operate around the clock.{' '}
              <span className="text-white/80">PsyberSec</span> brings nine focused security tools and a private-session browser with encrypted DNS and built-in site checks together to help you stay ahead.
            </p>
          </div>
          {/* 4-column Telemetry Strip */}
          <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-5">
            {THREAT_TELEMETRY.map((stat) => (
              <div
                key={stat.label}
                className={`glass-panel rounded-xl border ${stat.border} p-4 transition-colors hover:border-white/20`}
              >
                <p className={`font-mono text-2xl font-bold tracking-tight sm:text-3xl ${stat.accent}`}>
                  {stat.value}
                </p>
                <p className="mt-1 font-display text-sm font-medium text-white/90">{stat.label}</p>
                <p className="mt-1 font-mono text-[0.58rem] uppercase tracking-[0.18em] text-white/40">
                  {stat.sub}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── ADVERSARY PLAYBOOK VS PSYBERSEC COUNTERMEASURES ──────────── */}
        <section className="mt-20">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-red-400/85">
                Asymmetric Defense
              </p>
              <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
                What Hackers Do.{' '}
                <span className="text-cyan">How We Shut Them Down.</span>
              </h2>
            </div>
            <p className="max-w-md font-mono text-xs leading-relaxed text-white/45">
              Every attack vector relies on speed and blind spots. PsyberSec exposes the trap before
              the payload lands.
            </p>
          </div>

          <div className="space-y-4">
            {ADVERSARY_VS_DEFENSE.map((row) => (
              <div
                key={row.code}
                className="glass-panel grid overflow-hidden rounded-2xl border border-white/[0.08] lg:grid-cols-2"
              >
                {/* Left: What hackers can do */}
                <div className="relative border-b border-white/[0.06] bg-gradient-to-br from-red-950/25 via-black/40 to-transparent p-6 lg:border-b-0 lg:border-r">
                  <div className="mb-2 flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.22em] text-red-400">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Adversary Vector · {row.code}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">{row.threatTitle}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/55">{row.threatDesc}</p>
                </div>

                {/* Right: How much more we do to protect you */}
                <div className="relative flex flex-col justify-between bg-gradient-to-br from-violet-950/20 via-black/40 to-cyan-950/15 p-6">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.22em] text-cyan">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>PsyberSec Countermeasure · {row.defenseCode}</span>
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">{row.defenseTitle}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/70">{row.defenseDesc}</p>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <Link
                      to={row.to}
                      className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-cyan transition-colors hover:text-white"
                    >
                      <span>Deploy Module</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── PSYBERSEC SECURE BROWSER ─────────────────────────────────── */}
        <section className="mt-20">
          <div className="glass-panel relative overflow-hidden rounded-2xl border border-cyan/25 p-6 sm:p-8">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-0.5"
              style={{
                background: 'linear-gradient(90deg, transparent, #22d3ee, #8b5cf6, transparent)',
              }}
            />
            <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/[0.06] px-3 py-1 font-mono text-[0.62rem] uppercase tracking-[0.22em] text-cyan">
                  <Globe className="h-3.5 w-3.5" />
                  PsyberSec Browser
                </div>
                <h2 className="font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                  Browse with security tools close at hand.
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/60">
                  A privacy-focused browsing workspace with session-only data, encrypted DNS choices, and security inspection tools built into the experience.
                </p>
              </div>
              <Link
                to="/browser"
                className="inline-flex w-fit items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/[0.06] px-5 py-3 font-mono text-xs uppercase tracking-wider text-cyan transition-colors hover:border-cyan/60 hover:bg-cyan/[0.12] hover:text-white"
              >
                <span>Open Browser</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { title: 'Cookies Under Your Control', detail: 'Cookies are blocked by default in new tabs; allow them per tab when a site needs them.' },
                { title: 'Encrypted DNS & Malware Filtering', detail: 'Choose Cloudflare DNS-over-HTTPS, including malware and phishing filtering modes.' },
                { title: 'Site Security Report', detail: 'Inspect hostname resolution, TLS certificate status, and important security headers.' },
                { title: 'Session-Only Browsing', detail: 'History and cookies are not written to disk; tab data resets when the tab closes or the app reloads.' },
                { title: 'Password Exposure Check', detail: 'Check a password against breach data using a k-anonymity range lookup.' },
                { title: 'Tabs, Bookmarks & Tracker Controls', detail: 'Keep useful bookmarks and configure tracker/ad controls; tracker blocking is not fully wired to the backend yet.' },
              ].map((feature) => (
                <div key={feature.title} className="rounded-xl border border-white/[0.08] bg-black/30 p-4">
                  <h3 className="font-display text-base font-bold text-white">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/55">{feature.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── PRODUCT DOCUMENTATION ────────────────────────────────────── */}
        <section id="documentation" className="mt-20 scroll-mt-20">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-violet-soft">
                System Documentation
              </p>
              <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
                Module Architecture & Reference
              </h2>
            </div>

            {/* Category filter tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-1">
              {(
                [
                  { id: 'all', label: 'All (9)' },
                  { id: 'detection', label: 'Threat Detection' },
                  { id: 'network', label: 'File & Network' },
                  { id: 'identity', label: 'Identity' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDocFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-wider transition-all ${
                    docFilter === tab.id
                      ? 'bg-violet/25 text-white shadow-[0_0_12px_-3px_rgba(139,92,246,0.6)]'
                      : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.code}
                  className="glass-panel group flex flex-col justify-between rounded-2xl border border-white/[0.08] p-5 transition-all duration-200 hover:border-violet/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[0.6rem] tracking-widest text-white/50">
                        {mod.code}
                      </span>
                      <Icon className={`h-4 w-4 ${mod.accent}`} />
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold text-white">{mod.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/55">{mod.summary}</p>

                    <ul className="mt-4 space-y-1.5 border-t border-white/[0.06] pt-3">
                      {mod.specs.map((spec) => (
                        <li
                          key={spec}
                          className="flex items-center gap-2 font-mono text-[0.68rem] text-white/65"
                        >
                          <span className="h-1 w-1 rounded-full bg-cyan" />
                          {spec}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 pt-2">
                    <Link
                      to={mod.to}
                      className="inline-flex items-center gap-1.5 font-mono text-[0.7rem] uppercase tracking-wider text-violet-soft transition-colors group-hover:text-cyan"
                    >
                      <span>Open PsyberSec Tool</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── OPERATOR QUICK-START GUIDES ──────────────────────────────── */}
        <section id="guides" className="mt-20 scroll-mt-20">
          <div className="mb-8">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-cyan">
              Field Manual
            </p>
            <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
              Operator Quick-Start Guide
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {OPERATOR_GUIDES.map((g) => (
              <div
                key={g.step}
                className="hud-brackets glass-panel flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold tracking-[0.22em] text-cyan">
                      {g.step}
                    </span>
                    <Cpu className="h-4 w-4 text-white/25" />
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-white">{g.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">{g.body}</p>
                </div>

                <div className="mt-5">
                  <Link
                    to={g.link.to}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-wider text-white/75 transition-colors hover:border-cyan/40 hover:text-cyan"
                  >
                    <span>{g.link.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── BOTTOM CALL TO ACTION ────────────────────────────────────── */}
        <section className="mt-20">
          <div className="glass-panel relative overflow-hidden rounded-2xl border border-red-500/25 p-8 text-center sm:p-12">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-0.5"
              style={{
                background: 'linear-gradient(90deg, transparent, #ef4444, #8b5cf6, #22d3ee, transparent)',
              }}
            />
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-violet/30 bg-violet/10 px-3 py-1 font-mono text-[0.62rem] uppercase tracking-[0.25em] text-violet-soft">
              <Lock className="h-3 w-3" />
              Ready to Harden Your Perimeter
            </div>
            <h2 className="mt-4 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
              Step inside the <span className="text-red-400">PsyberSec</span> console.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/55">
              Authenticate at the security gate, configure your provider keys in Settings, and
              neutralize threats before they reach your devices.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                to="/psy"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 font-display text-sm font-bold text-white transition-transform hover:scale-[1.02]"
                style={{
                  background: 'linear-gradient(135deg, #7c1c1c 0%, #6d28d9 52%, #0e7490 100%)',
                  boxShadow: '0 0 0 1px rgba(239,68,68,0.35), 0 8px 30px rgba(139,92,246,0.35)',
                }}
              >
                <ShieldAlert className="h-4 w-4" />
                <span>Launch PsyberSec App</span>
              </Link>
              <Link
                to="/settings"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-white/75 transition-colors hover:border-violet/40 hover:text-white"
              >
                <span>Configure Settings</span>
              </Link>
              <Link
                to="/browser"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/[0.05] px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-cyan transition-colors hover:border-cyan/60 hover:bg-cyan/[0.1] hover:text-white"
              >
                <Globe className="h-4 w-4" />
                <span>Open Secure Browser</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-white/[0.06] pt-6 font-mono text-[0.62rem] uppercase tracking-[0.22em] text-white/30 sm:flex-row">
          <span>PsyberSec // Security Suite + Private Browser</span>
          <span className="text-red-400/60">The last line of defence.</span>
        </footer>
      </div>
    </div>
  );
}
