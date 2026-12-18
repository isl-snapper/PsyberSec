import { useState, useEffect, useRef } from 'react';
import {
  Globe,
  ShieldCheck,
  ShieldAlert,
  Shield,
  Bookmark,
  Trash2,
  Cookie,
  RadioTower,
  ExternalLink,
  Terminal,
  Lock,
} from 'lucide-react';
import { useBrowserStore } from '@/lib/browser-store';
import { PsyberLogo } from '@/components/cyber/PsyberLogo';
import { ThreatSigil } from '@/components/auth/ThreatSigil';
import type { BrowserTab, DnsMode } from '@/lib/browser-types';

const CLOUDFLARE_DNS_OPTIONS: Array<{
  mode: Exclude<DnsMode, 'off'>;
  title: string;
  endpoint: string;
  description: string;
  badge: string;
  accent: string;
  icon: typeof Lock;
}> = [
  {
    mode: 'standard',
    title: 'Cloudflare DNS (1.1.1.1)',
    endpoint: 'cloudflare-dns.com',
    description: 'Encrypts DNS queries via HTTPS with zero filtering.',
    badge: 'DoH Encrypted',
    accent: '#22d3ee',
    icon: Lock,
  },
  {
    mode: 'malware',
    title: 'Malware Blocking (1.1.1.2)',
    endpoint: 'security.cloudflare-dns.com',
    description: 'Encrypted DoH that blocks known malware & phishing domains.',
    badge: 'Malware Shield',
    accent: '#a78bfa',
    icon: ShieldCheck,
  },
  {
    mode: 'family',
    title: 'Family Protection (1.1.1.3)',
    endpoint: 'family.cloudflare-dns.com',
    description: 'Encrypted DoH that blocks malware and adult content.',
    badge: 'Family Filter',
    accent: '#ec4899',
    icon: Shield,
  },
];

// ── Rotating quotes ───────────────────────────────────────────────────────────
const QUOTES = [
  { text: 'The internet remembers everything.', accent: 'So do we.', tag: 'PSYBERSEC // INTEL' },
  { text: 'Anonymity is not a crime.', accent: 'Surveillance is.', tag: 'HOME // SIGNAL' },
  { text: 'Your cursor leaves fingerprints.', accent: 'We erase them.', tag: 'PSYBERSEC // RECON' },
  { text: 'Every connection is a decision.', accent: 'Make it yours.', tag: 'HOME // TUNNEL' },
  { text: 'The web was built open.', accent: 'We keep it that way.', tag: 'PSYBERSEC // PROXY' },
  { text: 'Privacy is not paranoia.', accent: 'It is posture.', tag: 'HOME // POSTURE' },
  { text: 'Trackers harvest. We block.', accent: 'You browse free.', tag: 'PSYBERSEC // SHIELD' },
];

// ── Floating threat strings (like auth page background) ───────────────────────
const THREAT_STRINGS = [
  'ACCESS::DENIED // intrusion.blocked()',
  '0xDEAD 0xBEEF PAYLOAD_NULLIFIED',
  'CVE-2024-9999 EXPLOIT_INTERCEPTED',
  'heap.overflow.detected → SANDBOX',
  'ROOTKIT_DETECTED → ERADICATED',
  'ARP_SPOOFING_DETECTED → BLOCKED',
  'RANSOMWARE sig=LOCKBIT → HALTED',
  'ZERO_DAY unpatched → SHIELDED',
  'C2_SERVER 185.220.x.x → SINKHOLE',
  'SQL::INJECTION → SANITIZED',
  'BRUTE_FORCE rate_limit=0 → BAN',
  'keylogger.dll → MEMORY_WIPED',
  'lateral.movement → ISOLATED',
  'beacon.interval=60s → JAMMED',
  'exfil.stream 443 → SEVERED',
  'MIMIKATZ lsass.dump → BLOCKED',
  'TOR_NODE exit.relay → FLAGGED',
  'script src=[BLOCKED] XSS_NEUTERED',
  '>>PSYBERSEC PROTECTING<<',
  'threat.actor = NEUTRALIZED',
  'privilege.escalation → REVOKED',
  'BOTNET cmd.recv → DISCARDED',
  'cryptominer.wasm → DISABLED',
  'FIREWALL_BREACH → COUNTER_MEASURE',
  'SHA256::VERIFY SIGNATURE_INVALID',
];

// ── Stats strip ───────────────────────────────────────────────────────────────
const STATS = [
  { value: '3.4B+', label: 'Threats Intercepted', accent: '#ef4444', border: 'rgba(239,68,68,0.2)' },
  { value: '<12ms', label: 'Proxy Response', accent: '#22d3ee', border: 'rgba(34,211,238,0.2)' },
  { value: '100%', label: 'EXIF Scrubbed', accent: '#a78bfa', border: 'rgba(139,92,246,0.2)' },
  { value: '0', label: 'Logs Stored', accent: '#ec4899', border: 'rgba(236,72,153,0.2)' },
];

// ── Floating threat text canvas ───────────────────────────────────────────────
function ThreatRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    type Particle = {
      x: number; y: number; speed: number;
      text: string; alpha: number; size: number;
      color: string;
    };

    const COLORS = ['rgba(239,68,68,', 'rgba(34,211,238,', 'rgba(167,139,250,', 'rgba(236,72,153,'];
    const particles: Particle[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * (canvas.width || 1200),
      y: Math.random() * (canvas.height || 700),
      speed: 0.18 + Math.random() * 0.28,
      text: THREAT_STRINGS[Math.floor(Math.random() * THREAT_STRINGS.length)],
      alpha: 0.06 + Math.random() * 0.12,
      size: 10 + Math.random() * 3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    let raf: number;
    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        ctx.font = `${p.size}px "JetBrains Mono", monospace`;
        ctx.fillStyle = `${p.color}${p.alpha})`;
        ctx.fillText(p.text, p.x, p.y);
        p.y += p.speed;
        if (p.y > canvas.height + 30) {
          p.y = -30;
          p.x = Math.random() * canvas.width;
          p.text = THREAT_STRINGS[Math.floor(Math.random() * THREAT_STRINGS.length)];
        }
      }
      raf = requestAnimationFrame(draw);
    }
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full opacity-80"
      aria-hidden="true"
    />
  );
}

// ── Toggle ────────────────────────────────────────────────────────────────────
function Toggle({ on, onChange, accent = '#22d3ee' }: { on: boolean; onChange: () => void; accent?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onChange}
      className="relative flex h-6 w-11 shrink-0 items-center rounded-full border transition-all duration-300 focus:outline-none"
      style={{
        background: on ? `${accent}22` : 'rgba(255,255,255,0.04)',
        borderColor: on ? `${accent}55` : 'rgba(255,255,255,0.1)',
        boxShadow: on ? `0 0 12px -3px ${accent}88` : 'none',
      }}
    >
      <span
        className="absolute h-4 w-4 rounded-full transition-all duration-300"
        style={{
          left: on ? 'calc(100% - 1.25rem)' : '3px',
          background: on ? accent : 'rgba(255,255,255,0.3)',
          boxShadow: on ? `0 0 8px ${accent}` : 'none',
        }}
      />
    </button>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export function BrowserNewTabPage({ tab }: { tab: BrowserTab }) {
  const navigate = useBrowserStore((s) => s.navigate);
  const bookmarks = useBrowserStore((s) => s.bookmarks);
  const removeBookmark = useBrowserStore((s) => s.removeBookmark);
  const updateTab = useBrowserStore((s) => s.updateTab);
  const settings = useBrowserStore((s) => s.settings);
  const setBlockTrackers = useBrowserStore((s) => s.setBlockTrackers);
  const setAllowCookiesDefault = useBrowserStore((s) => s.setAllowCookiesDefault);
  const setDnsMode = useBrowserStore((s) => s.setDnsMode);

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [quoteVisible, setQuoteVisible] = useState(true);
  const [urlInput, setUrlInput] = useState('');
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const iv = setInterval(() => {
      setQuoteVisible(false);
      setTimeout(() => {
        setQuoteIdx((i) => (i + 1) % QUOTES.length);
        setQuoteVisible(true);
      }, 500);
    }, 7000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const iv = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim()) return;
    navigate(tab.id, urlInput.trim());
  }

  function toggleCookies() {
    updateTab(tab.id, { allowCookies: !tab.allowCookies });
    setAllowCookiesDefault(!tab.allowCookies);
  }

  const q = QUOTES[quoteIdx];
  const hh = time.getHours().toString().padStart(2, '0');
  const mm = time.getMinutes().toString().padStart(2, '0');
  const ss = time.getSeconds().toString().padStart(2, '0');

  return (
    <div className="scanlines grain relative flex h-full flex-col overflow-y-auto" style={{ background: '#04030a' }}>

      {/* ── AMBIENT ATMOSPHERE ────────────────────────────────────────────── */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 8% 5%, rgba(239,68,68,0.10) 0%, transparent 65%),' +
            'radial-gradient(ellipse 60% 50% at 90% 10%, rgba(139,92,246,0.12) 0%, transparent 65%),' +
            'radial-gradient(ellipse 50% 40% at 50% 100%, rgba(34,211,238,0.07) 0%, transparent 70%)',
        }}
      />

      {/* ── FLOATING THREAT RAIN ──────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <ThreatRain />
      </div>

      {/* ── GRID LINES ───────────────────────────────────────────────────── */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(34,211,238,0.06) 1px, transparent 1px),' +
            'linear-gradient(to bottom, rgba(139,92,246,0.06) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
        aria-hidden="true"
      />

      {/* ── TOP ACCENT LINE ──────────────────────────────────────────────── */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, #ef4444, #8b5cf6, #22d3ee, transparent)' }}
        aria-hidden="true"
      />

      {/* ═══════════════════════════════════════════════════════════════════
          CONTENT
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="relative z-10 flex flex-1 flex-col">

        {/* ── HERO: two-column layout ───────────────────────────────────── */}
        <div className="grid min-h-[62vh] gap-0 lg:grid-cols-[1fr_420px]">

          {/* LEFT: big copy + search ───────────────────────────────────── */}
          <div className="flex flex-col justify-center px-8 py-12 sm:px-14">

            {/* Alert badge */}
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-red-500/30 bg-red-500/[0.07] px-3.5 py-1.5 backdrop-blur-sm">
              <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
              <span className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-red-300/90">
                Secure Browser · Tunnel Ready
              </span>
            </div>

            {/* Giant quote text */}
            <h1
              className="font-display font-black leading-[0.93] tracking-tight text-white"
              style={{
                fontSize: 'clamp(2.4rem, 5vw, 4rem)',
                transition: 'opacity 0.5s ease',
                opacity: quoteVisible ? 1 : 0,
              }}
            >
              {q.text}{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #a78bfa 0%, #22d3ee 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {q.accent}
              </span>
            </h1>

            <p
              className="mt-3 font-mono text-[0.6rem] uppercase tracking-[0.35em] text-violet-soft/60"
              style={{ opacity: quoteVisible ? 1 : 0, transition: 'opacity 0.5s ease 0.1s' }}
            >
              — {q.tag}
            </p>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="mt-10">
              <div
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/50 px-5 py-3.5 backdrop-blur-sm transition-all focus-within:border-cyan/40"
                style={{ boxShadow: '0 0 30px -12px rgba(34,211,238,0.15)' }}
              >
                <Globe className="h-4 w-4 shrink-0 text-cyan/50" />
                <input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Search the web or enter an address…"
                  className="min-w-0 flex-1 bg-transparent font-mono text-sm text-white/90 outline-none placeholder:text-white/25"
                  autoFocus
                />
                {urlInput && (
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-cyan transition-colors hover:bg-cyan/20"
                  >
                    Go →
                  </button>
                )}
              </div>
            </form>

            {/* Clock + posture strip */}
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <div
                className="hud-brackets rounded-lg border border-cyan/20 bg-black/40 px-4 py-2"
                style={{ boxShadow: '0 0 14px -6px rgba(34,211,238,0.3)' }}
              >
                <p className="font-mono text-lg font-bold tracking-widest text-cyan">
                  {hh}:{mm}<span className="anim-caret text-cyan/50">:{ss}</span>
                </p>
                <p className="mt-0.5 font-mono text-[0.52rem] uppercase tracking-[0.25em] text-white/30">
                  {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 font-mono text-[0.6rem] uppercase tracking-wider">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      background: settings.blockTrackers ? '#22d3ee' : 'rgba(255,255,255,0.2)',
                      boxShadow: settings.blockTrackers ? '0 0 6px #22d3ee' : 'none',
                      animation: settings.blockTrackers ? 'pulse 2s infinite' : 'none',
                    }}
                  />
                  <span className={settings.blockTrackers ? 'text-cyan' : 'text-white/30'}>
                    {settings.blockTrackers ? 'Trackers Blocked' : 'Trackers Allowed'}
                  </span>
                </span>
                <span className="text-white/15">·</span>
                <span className="font-mono text-[0.6rem] uppercase tracking-wider text-white/30">
                  {tab.allowCookies ? '🍪 Cookies On' : '🛡 Cookies Off'}
                </span>
                <span className="text-white/15">·</span>
                <span
                  className={`font-mono text-[0.6rem] uppercase tracking-wider ${
                    settings.dnsMode && settings.dnsMode !== 'off' ? 'text-cyan' : 'text-white/30'
                  }`}
                >
                  {settings.dnsMode === 'standard'
                    ? 'DoH 1.1.1.1'
                    : settings.dnsMode === 'malware'
                      ? 'DoH Malware'
                      : settings.dnsMode === 'family'
                        ? 'DoH Family'
                        : 'DNS Standard OS'}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Threat Sigil + countermeasure card ─────────────────── */}
          <div className="relative hidden flex-col items-center justify-center gap-6 border-l border-white/[0.05] bg-gradient-to-b from-black/30 to-transparent px-8 py-10 lg:flex">
            {/* Sigil */}
            <div className="relative">
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(239,68,68,0.08) 0%, rgba(139,92,246,0.06) 50%, transparent 75%)',
                  animation: 'pulse 3s ease-in-out infinite',
                }}
              />
              <ThreatSigil />
            </div>

            {/* Countermeasure grid card */}
            <div
              className="glass-panel w-full overflow-hidden rounded-2xl border border-white/[0.08]"
              style={{ boxShadow: '0 0 30px -10px rgba(139,92,246,0.2)' }}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, #ef4444, #8b5cf6, transparent)' }}
              />
              <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                <div className="flex items-center gap-2">
                  <PsyberLogo className="h-5 w-5" />
                  <div>
                    <p className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-red-400">
                      Live Tunnel Status
                    </p>
                    <p className="font-display text-xs font-semibold text-white">
                      Countermeasure Grid
                    </p>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-0.5 font-mono text-[0.55rem] uppercase tracking-wider text-cyan">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan" />
                  Armed
                </span>
              </div>

              <div className="space-y-1.5 p-3">
                {[
                  { tag: 'PROXY', msg: 'Secure tunnel active', color: 'text-cyan' },
                  { tag: 'TRACK', msg: settings.blockTrackers ? 'Tracker shield online' : 'Shield offline', color: settings.blockTrackers ? 'text-cyan' : 'text-white/30' },
                  { tag: 'COOKIE', msg: tab.allowCookies ? 'Cookies permitted' : 'Cookies stripped', color: tab.allowCookies ? 'text-warn' : 'text-violet-soft' },
                  {
                    tag: 'DoH',
                    msg:
                      settings.dnsMode === 'standard'
                        ? 'Cloudflare 1.1.1.1 active'
                        : settings.dnsMode === 'malware'
                          ? 'Malware DNS 1.1.1.2 active'
                          : settings.dnsMode === 'family'
                            ? 'Family DNS 1.1.1.3 active'
                            : 'System DNS (unencrypted)',
                    color: settings.dnsMode && settings.dnsMode !== 'off' ? 'text-cyan' : 'text-white/30',
                  },
                  { tag: 'SCRUB', msg: 'EXIF metadata cleaner ready', color: 'text-magenta-soft' },
                ].map((line) => (
                  <div
                    key={line.tag}
                    className="flex items-center justify-between rounded-lg border border-white/[0.05] bg-black/40 px-3 py-2"
                  >
                    <span className={`flex items-center gap-2 font-mono text-[0.65rem] text-white/60`}>
                      <Terminal className={`h-3 w-3 ${line.color}`} />
                      {line.msg}
                    </span>
                    <span className={`font-mono text-[0.55rem] tracking-widest ${line.color}`}>
                      [{line.tag}]
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2.5 font-mono text-[0.55rem] uppercase tracking-widest">
                <span className="text-white/25">PsyBrowser</span>
                <span className="text-red-400/70">Zero Logs</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── PRIVACY CONTROLS ─────────────────────────────────────────────── */}
        <section className="border-y border-white/[0.07] px-8 py-7 sm:px-14 sm:py-8" style={{ background: 'linear-gradient(110deg, rgba(34,211,238,0.045), rgba(139,92,246,0.055) 52%, rgba(236,72,153,0.035))' }}>
          <div className="mb-5 flex items-center gap-2.5">
            <Shield className="h-4 w-4 text-cyan" />
            <h2 className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-white/75">
              Privacy Controls
            </h2>
            <span className="ml-auto font-mono text-[0.55rem] uppercase tracking-wider text-white/30">
              Configure your protection
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5 xl:gap-4">
            <div className="flex min-h-[154px] flex-col rounded-xl border border-cyan/25 bg-cyan/[0.055] p-4 shadow-[0_8px_24px_-18px_rgba(34,211,238,0.55)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <RadioTower className="h-4 w-4 shrink-0 text-cyan" />
                  <p className="font-display text-xs font-bold text-white/90">Block Trackers</p>
                </div>
                <Toggle on={settings.blockTrackers} onChange={() => setBlockTrackers(!settings.blockTrackers)} accent="#22d3ee" />
              </div>
              <p className="mt-3 text-[0.65rem] leading-relaxed text-white/45">Blocks ad pixels, analytics beacons, and social widgets.</p>
              <span className={`mt-auto pt-3 font-mono text-[0.52rem] uppercase tracking-wider ${settings.blockTrackers ? 'text-cyan' : 'text-white/35'}`}>
                {settings.blockTrackers ? '● Shield active' : '○ Shield paused'}
              </span>
            </div>

            <div className={`flex min-h-[154px] flex-col rounded-xl border p-4 ${tab.allowCookies ? 'border-amber-400/30 bg-amber-400/[0.055]' : 'border-violet-300/20 bg-violet-300/[0.045]'}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  {tab.allowCookies ? <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" /> : <Cookie className="h-4 w-4 shrink-0 text-violet-300" />}
                  <p className="font-display text-xs font-bold text-white/90">Allow Cookies</p>
                </div>
                <Toggle on={tab.allowCookies} onChange={toggleCookies} accent="#f59e0b" />
              </div>
              <p className="mt-3 text-[0.65rem] leading-relaxed text-white/45">Applies to this tab. Some sites need cookies to work.</p>
              <span className={`mt-auto pt-3 font-mono text-[0.52rem] uppercase tracking-wider ${tab.allowCookies ? 'text-amber-300' : 'text-violet-200/70'}`}>
                {tab.allowCookies ? 'Cookies enabled' : 'Cookies blocked'}
              </span>
            </div>

            {CLOUDFLARE_DNS_OPTIONS.map((opt) => {
              const isOn = settings.dnsMode === opt.mode;
              const Icon = opt.icon;
              return (
                <div key={opt.mode} className="flex min-h-[154px] flex-col rounded-xl border p-4 transition-colors" style={{ borderColor: isOn ? `${opt.accent}66` : 'rgba(255,255,255,0.1)', background: isOn ? `${opt.accent}12` : 'rgba(255,255,255,0.025)', boxShadow: isOn ? `0 8px 24px -18px ${opt.accent}aa` : 'none' }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" style={{ color: isOn ? opt.accent : 'rgba(255,255,255,0.5)' }} />
                      <p className="font-display text-xs font-bold leading-snug text-white/90">{opt.title}</p>
                    </div>
                    <Toggle on={isOn} onChange={() => setDnsMode(isOn ? 'off' : opt.mode)} accent={opt.accent} />
                  </div>
                  <p className="mt-3 text-[0.65rem] leading-relaxed text-white/45">{opt.description}</p>
                  <span className="mt-auto truncate pt-3 font-mono text-[0.52rem] uppercase tracking-wider" style={{ color: isOn ? opt.accent : 'rgba(255,255,255,0.3)' }}>
                    {isOn ? `● ${opt.badge}` : opt.endpoint}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-2 font-mono text-[0.55rem] text-white/30">
            <Lock className="h-3 w-3 shrink-0 text-violet-300/70" />
            <p>Traffic routes through the secure proxy. Cookie and DNS choices apply to this tab and its requests.</p>
          </div>
        </section>

        {/* ── TELEMETRY STRIP ──────────────────────────────────────────────── */}
        <div
          className="relative border-t border-white/[0.07] px-8 py-6 sm:px-14"
          style={{ background: 'rgba(0,0,0,0.3)' }}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="glass-panel rounded-xl border p-4 transition-colors hover:border-white/20"
                style={{ borderColor: s.border }}
              >
                <p className="font-mono text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: s.accent }}>
                  {s.value}
                </p>
                <p className="mt-1 font-display text-sm font-medium text-white/80">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── BOOKMARKS ────────────────────────────────────────────────────── */}
        <div className="border-t border-white/[0.07]">

          {/* Bookmarks ───────────────────────────────────────────────────── */}
          <div className="px-8 py-8 sm:px-14">
            <div className="mb-5 flex items-center gap-2.5">
              <Bookmark className="h-4 w-4 text-violet-soft" />
              <h2 className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-violet-soft/80">
                Bookmarks
              </h2>
              <span className="ml-auto rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[0.58rem] text-white/30">
                {bookmarks.length} saved
              </span>
            </div>

            {bookmarks.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/[0.07] py-14 text-center"
                style={{ background: 'rgba(139,92,246,0.02)' }}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet/20 bg-violet/10">
                  <Bookmark className="h-5 w-5 text-violet/50" />
                </div>
                <div>
                  <p className="font-display text-sm font-semibold text-white/40">No bookmarks yet</p>
                  <p className="mt-1 font-mono text-[0.6rem] text-white/20">
                    Hit ★ in the toolbar while on a page to save it here.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {bookmarks.map((bm) => (
                  <div key={bm.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => navigate(tab.id, bm.url)}
                      className="glass-panel flex w-full flex-col gap-2 rounded-xl border border-white/[0.07] p-3.5 text-left transition-all hover:border-violet/40"
                      style={{ boxShadow: 'none' }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 20px -8px rgba(139,92,246,0.4)';
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.boxShadow = 'none';
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04]">
                          <Globe className="h-3 w-3 text-cyan/60" />
                        </div>
                        <span className="truncate font-display text-xs font-semibold text-white/90">
                          {bm.title}
                        </span>
                      </div>
                      <p className="truncate font-mono text-[0.57rem] text-white/30">{bm.url}</p>
                    </button>
                    <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => navigate(tab.id, bm.url)}
                        className="flex h-5 w-5 items-center justify-center rounded bg-black/70 text-white/40 transition-colors hover:text-cyan"
                      >
                        <ExternalLink className="h-2.5 w-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBookmark(bm.id)}
                        className="flex h-5 w-5 items-center justify-center rounded bg-black/70 text-white/40 transition-colors hover:text-danger"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* ── FOOTER ───────────────────────────────────────────────────────── */}
        <footer
          className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-8 py-4 sm:px-14"
          style={{ background: 'rgba(0,0,0,0.5)' }}
        >
          <div className="flex items-center gap-2.5">
            <PsyberLogo className="h-4 w-4 opacity-60" />
            <span className="font-mono text-[0.58rem] uppercase tracking-[0.25em] text-white/25">
              PsyBrowser // Secure Browser
            </span>
          </div>
          <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-red-400/50">
            The last line of defence.
          </span>
        </footer>
      </div>
    </div>
  );
}
