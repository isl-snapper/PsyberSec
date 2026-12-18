import { useState } from 'react';
import { ArrowRight, ShieldCheck, Chrome, AlertTriangle } from 'lucide-react';
import { PsyberLogo } from '@/components/cyber/PsyberLogo';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { DotMatrixCanvas } from '@/components/canvas/DotMatrixCanvas';
import { ThreatSigil } from '@/components/auth/ThreatSigil';
import { useAuthStore } from '@/lib/auth-store';

export function AuthPage() {
  const enterGuestMode = useAuthStore((state) => state.enterGuestMode);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } =
      mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { data: { username: username.trim() } },
          });
    if (error) setError(error.message);
    setLoading(false);
  }

  async function handleGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  }

  const hudCorners: React.CSSProperties[] = [
    { top: 14, left: 14, borderTop: '1px solid', borderLeft: '1px solid', borderRadius: '5px 0 0 0', borderColor: 'rgba(239,68,68,0.55)' },
    { top: 14, right: 14, borderTop: '1px solid', borderRight: '1px solid', borderRadius: '0 5px 0 0', borderColor: 'rgba(34,211,238,0.5)' },
    { bottom: 14, left: 14, borderBottom: '1px solid', borderLeft: '1px solid', borderRadius: '0 0 0 5px', borderColor: 'rgba(167,139,250,0.5)' },
    { bottom: 14, right: 14, borderBottom: '1px solid', borderRight: '1px solid', borderRadius: '0 0 5px 0', borderColor: 'rgba(239,68,68,0.45)' },
  ];

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem)] w-full items-stretch justify-center overflow-hidden" style={{ background: '#04030a' }}>
      <style>{`
        @keyframes auth-page-in  { from{ opacity:0; } to{ opacity:1; } }
        @keyframes auth-rain-in  { from{ opacity:0; } to{ opacity:0.9; } }
        @keyframes auth-up-in    { from{ opacity:0; transform:translateY(22px); } to{ opacity:1; transform:translateY(0); } }
        @keyframes auth-left-in  { from{ opacity:0; transform:translateX(-18px); } to{ opacity:1; transform:translateX(0); } }
        @keyframes auth-right-in { from{ opacity:0; transform:translateX(28px); } to{ opacity:1; transform:translateX(0); } }
        @keyframes auth-badge-in { from{ opacity:0; transform:scale(0.88); } to{ opacity:1; transform:scale(1); } }
        @keyframes auth-line-in  { from{ scaleX:0; opacity:0; } to{ scaleX:1; opacity:1; } }
        @keyframes auth-flash    {
          0%  { opacity:0; }
          8%  { opacity:0.18; }
          20% { opacity:0; }
          100%{ opacity:0; }
        }
        .auth-page-in    { animation: auth-page-in  0.18s ease-out both; }
        .auth-rain-in    { animation: auth-rain-in  1.1s  ease-out 0.05s both; }
        .auth-logo-in    { animation: auth-left-in  0.28s cubic-bezier(0.22,1,0.36,1) 0.15s both; }
        .auth-tag-in     { animation: auth-up-in    0.25s cubic-bezier(0.22,1,0.36,1) 0.3s  both; }
        .auth-h1-in      { animation: auth-up-in    0.32s cubic-bezier(0.22,1,0.36,1) 0.38s both; }
        .auth-sub-in     { animation: auth-up-in    0.28s cubic-bezier(0.22,1,0.36,1) 0.48s both; }
        .auth-chips-in   { animation: auth-up-in    0.25s cubic-bezier(0.22,1,0.36,1) 0.58s both; }
        .auth-panel-in   { animation: auth-right-in 0.35s cubic-bezier(0.22,1,0.36,1) 0.12s both; }
        .auth-badge2-in  { animation: auth-badge-in 0.22s cubic-bezier(0.34,1.56,0.64,1) 0.3s  both; }
        .auth-heading-in { animation: auth-up-in    0.28s cubic-bezier(0.22,1,0.36,1) 0.38s both; }
        .auth-tabs-in    { animation: auth-up-in    0.25s cubic-bezier(0.22,1,0.36,1) 0.45s both; }
        .auth-f1-in      { animation: auth-up-in    0.22s cubic-bezier(0.22,1,0.36,1) 0.52s both; }
        .auth-f2-in      { animation: auth-up-in    0.22s cubic-bezier(0.22,1,0.36,1) 0.58s both; }
        .auth-f3-in      { animation: auth-up-in    0.22s cubic-bezier(0.22,1,0.36,1) 0.62s both; }
        .auth-cta-in     { animation: auth-up-in    0.25s cubic-bezier(0.22,1,0.36,1) 0.7s  both; }
        .auth-alt-in     { animation: auth-up-in    0.22s cubic-bezier(0.22,1,0.36,1) 0.8s  both; }
        .auth-foot-in    { animation: auth-up-in    0.2s  cubic-bezier(0.22,1,0.36,1) 0.9s  both; }
        .auth-flash      { animation: auth-flash    0.6s  ease-out 0.0s both; }

        /* ── Right panel: HUD ambience ──────────────────────── */
        @keyframes auth-grid-pan  { from{ background-position:0 0; } to{ background-position:56px 56px; } }
        @keyframes auth-beam      { 0%{ top:-18%; opacity:0; } 12%{ opacity:.55; } 55%{ opacity:.3; } 100%{ top:104%; opacity:0; } }
        @keyframes auth-corner    { 0%,100%{ opacity:.3; } 50%{ opacity:.85; } }
        @keyframes auth-shimmer   { 0%{ left:-30%; opacity:0; } 18%{ opacity:.9; } 82%{ opacity:.9; } 100%{ left:110%; opacity:0; } }
        @keyframes auth-cta-sweep { 0%{ transform:translateX(-160%) skewX(-18deg); } 60%,100%{ transform:translateX(340%) skewX(-18deg); } }
        .auth-grid      { animation: auth-grid-pan  20s linear infinite; }
        .auth-beam      { animation: auth-beam      8s  cubic-bezier(.4,0,.2,1) 1.1s infinite; }
        .auth-corner    { animation: auth-corner    4.6s ease-in-out infinite; }
        .auth-shimmer   { animation: auth-shimmer   6.5s ease-in-out 1.3s infinite; }
        .auth-cta-sweep { animation: auth-cta-sweep 6s   ease-in-out 1.7s infinite; }
        .auth-panel:focus-within .auth-corner { opacity:1 !important; animation-duration:2.2s; }
        @media (prefers-reduced-motion: reduce) {
          .auth-grid, .auth-beam, .auth-corner, .auth-shimmer, .auth-cta-sweep { animation: none !important; }
        }
      `}</style>

      {/* ── LEFT HERO PANEL ─────────────────────────────────── */}
      <div className="hidden">

        {/* Code-rain background — fades in slowly */}
        <div className="absolute inset-0 auth-rain-in">
          <DotMatrixCanvas theme="dark" />
        </div>

        {/* Gradient veils so copy is readable */}
        <div className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(to right, rgba(4,3,10,0.15) 0%, rgba(4,3,10,0.0) 60%, rgba(4,3,10,0.85) 100%)' }} />
        <div className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, rgba(4,3,10,0.6) 0%, rgba(4,3,10,0.1) 35%, rgba(4,3,10,0.1) 65%, rgba(4,3,10,0.7) 100%)' }} />

        {/* Danger-red ambient pulse at center-left */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-start pl-20">
          <div className="rounded-full" style={{
            width: 560, height: 560,
            background: 'radial-gradient(circle, rgba(239,68,68,0.055) 0%, rgba(139,92,246,0.04) 50%, transparent 75%)',
            animation: 'pulse 3s ease-in-out infinite'
          }} />
        </div>

        {/* Logo */}
        <div className="auth-logo-in relative z-10 flex items-center gap-2.5 p-10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/30 bg-[#0a0310] shadow-[0_0_20px_-4px_rgba(239,68,68,0.5)]">
            <PsyberLogo className="h-7 w-7" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight text-white/90">
            Psyber<span style={{ color: '#ef4444' }}>Sec</span>
          </span>
        </div>

        {/* CENTREPIECE: massive animated threat sigil */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8">
          {/* Copy under the sigil */}
          <div className="text-center">
            <p className="auth-tag-in mb-2 font-mono text-[0.65rem] uppercase tracking-[0.35em]"
              style={{ color: 'rgba(239,68,68,0.7)' }}>
              ⚠ &nbsp;Threat countermeasures · active
            </p>
            <h1 className="auth-h1-in font-display font-black leading-[0.95] tracking-tight"
              style={{ fontSize: 'clamp(2.8rem, 5vw, 4.2rem)' }}>
              <span className="text-white">Hackers'</span>{' '}
              <span style={{
                background: 'linear-gradient(135deg, #ef4444 0%, #a78bfa 50%, #22d3ee 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>Nightmare.</span>
            </h1>
            <p className="auth-sub-in mx-auto mt-3 max-w-xs text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>
              The cyber world is dangerous. PsyberSec makes it
              dangerous for them.
            </p>
          </div>

          {/* Threat ticker */}
          <div className="auth-chips-in flex flex-wrap justify-center gap-2">
            {[
              { label: '247 threats blocked', color: '#ef4444' },
              { label: 'Zero breaches', color: '#22d3ee' },
              { label: 'Fully encrypted', color: '#a78bfa' },
            ].map(({ label, color }) => (
              <span key={label} className="flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[0.6rem] uppercase tracking-wider backdrop-blur-sm"
                style={{ borderColor: `${color}30`, color: `${color}90`, background: `${color}08` }}>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: color }} />
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom rule */}
        <div className="relative z-10 flex items-center justify-between px-10 py-5"
          style={{ borderTop: '1px solid rgba(239,68,68,0.1)' }}>
          <span className="font-mono text-[0.6rem] uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.15)' }}>PsyberSec</span>
          <span className="font-mono text-[0.6rem] uppercase tracking-widest" style={{ color: 'rgba(239,68,68,0.3)' }}>The last line of defence.</span>
        </div>
      </div>

      {/* ── RIGHT FORM PANEL ─────────────────────────────────── */}
      <div
        className="auth-panel auth-panel-in relative z-10 flex h-full w-full max-w-none flex-col justify-center overflow-hidden border-0 px-5 py-4 shadow-2xl sm:px-10 sm:py-5"
        style={{
          background: 'linear-gradient(145deg, rgba(27,16,43,0.97) 0%, rgba(13,22,43,0.97) 48%, rgba(13,35,49,0.97) 100%)',
          border: '1px solid rgba(167,139,250,0.32)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), 0 28px 90px rgba(99,102,241,0.2)',
        }}
      >
        {/* ── Ambient HUD layers (non-interactive) ──────────── */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {/* Oversized translucent sigil watermark behind the sign-in panel */}
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.055]">
            <div style={{ transform: 'scale(1.55)' }}>
              <ThreatSigil />
            </div>
          </div>
          {/* Drifting tech grid */}
          <div className="auth-grid absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'linear-gradient(rgba(239,68,68,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.06) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
              WebkitMaskImage: 'radial-gradient(ellipse 75% 60% at 50% 32%, #000 15%, transparent 78%)',
              maskImage: 'radial-gradient(ellipse 75% 60% at 50% 32%, #000 15%, transparent 78%)',
            }} />

          {/* Corner washes */}
          <div className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(139,92,246,0.10), transparent 62%), radial-gradient(ellipse at 50% 105%, rgba(239,68,68,0.08), transparent 58%)' }} />

          {/* Vertical scanning beam */}
          <div className="auth-beam absolute inset-x-0 h-36"
            style={{
              background: 'linear-gradient(to bottom, transparent, rgba(34,211,238,0.05) 40%, rgba(34,211,238,0.13) 50%, rgba(34,211,238,0.05) 60%, transparent)',
              filter: 'blur(7px)',
            }} />

          {/* Faint CRT scanlines */}
          <div className="absolute inset-0 opacity-40"
            style={{ backgroundImage: 'repeating-linear-gradient(to bottom, rgba(255,255,255,0.025) 0 1px, transparent 1px 3px)' }} />

          {/* Ambient glow behind form */}
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 rounded-full"
            style={{ width: 320, height: 320,
              background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)',
              animation: 'pulse 4s ease-in-out infinite' }} />

          {/* Left edge light */}
          <div className="absolute inset-y-0 left-0 w-px"
            style={{
              background: 'linear-gradient(180deg, transparent, rgba(239,68,68,0.55) 22%, rgba(167,139,250,0.45) 52%, rgba(34,211,238,0.4) 78%, transparent)',
              opacity: 0.75,
            }} />
        </div>

        {/* HUD corner brackets — brighten while typing */}
        {hudCorners.map((corner, i) => (
          <div key={i} className="auth-corner pointer-events-none absolute z-0 h-4 w-4" style={corner} />
        ))}

        {/* Top danger stripe with travelling highlight */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden">
          <div className="h-full w-full"
            style={{ background: 'linear-gradient(90deg, transparent, #ef4444, #a78bfa, #22d3ee, transparent)' }} />
          <div className="auth-shimmer absolute inset-y-0 w-1/4"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)' }} />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-lg flex-col">
        {/* Mobile logo */}
        <div className="mb-3 flex items-center gap-2 lg:hidden sm:mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-500/30 bg-[#0a0310]">
            <PsyberLogo className="h-6 w-6" />
          </div>
          <span className="font-display text-base font-semibold text-white/90">
            Psyber<span style={{ color: '#ef4444' }}>Sec</span>
          </span>
        </div>

        {/* Auth state warning badge */}
        <div className="auth-badge2-in relative z-10 mb-4 text-center sm:mb-5">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 sm:mb-4"
            style={{ borderColor: 'rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.06)' }}>
            <AlertTriangle className="h-3 w-3" style={{ color: '#ef4444' }} />
            <span className="font-mono text-[0.6rem] uppercase tracking-[0.25em]" style={{ color: 'rgba(239,68,68,0.8)' }}>
              Identity Verification Required
            </span>
          </div>

          <h2 className="auth-heading-in font-display text-4xl font-black tracking-tight text-white leading-[1.05]">
            {mode === 'signin' ? (
              <>Your vault<br /><span style={{
                background: 'linear-gradient(135deg, #ef4444 0%, #a78bfa 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>awaits.</span></>
            ) : (
              <>Initialize<br /><span style={{ color: '#a78bfa' }}>access.</span></>
            )}
          </h2>
          <p className="mt-2 text-sm" style={{ color: 'rgba(255,255,255,0.62)' }}>
            {mode === 'signin'
              ? 'Sign in to continue your secured session.'
              : 'Set up your encrypted workspace.'}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="auth-tabs-in relative z-10 mx-auto mb-4 flex w-full max-w-lg rounded-xl p-1 sm:mb-5"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(239,68,68,0.1)' }}>
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(null); }}
              className="flex-1 rounded-lg py-2 font-display text-sm font-semibold transition-all duration-200"
              style={mode === m ? {
                background: 'linear-gradient(135deg, rgba(239,68,68,0.15) 0%, rgba(139,92,246,0.15) 100%)',
                color: '#fff',
                boxShadow: '0 0 0 1px rgba(239,68,68,0.3)',
              } : { color: 'rgba(255,255,255,0.3)' }}
            >
              {m === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="relative z-10 mx-auto w-full max-w-lg space-y-3 sm:space-y-4">
          {mode === 'signup' && (
            <div className="auth-f1-in">
            <Input
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a username"
              autoComplete="username"
              maxLength={32}
              required
            />
            </div>
          )}
          <div className="auth-f2-in">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="operator@domain.com"
            required
          />
          </div>
          <div className="auth-f3-in">
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            required
            minLength={mode === 'signup' ? 6 : undefined}
          />
          </div>

          {error && (
            <p className="rounded-lg border px-3 py-2.5 font-mono text-xs"
              style={{ borderColor: 'rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)', color: '#fca5a5' }}>
              {error}
            </p>
          )}

          {/* Primary CTA — dramatic gradient */}
          <div className="auth-cta-in">
          <button
            type="submit"
            disabled={loading}
            className="relative w-full overflow-hidden rounded-xl px-6 py-3.5 font-display text-sm font-bold text-white transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
            style={{
              background: 'linear-gradient(135deg, #7c1c1c 0%, #6d28d9 50%, #0e7490 100%)',
              boxShadow: '0 0 0 1px rgba(239,68,68,0.3), 0 8px 32px rgba(139,92,246,0.2)',
            }}
          >
            <span className="flex items-center justify-center gap-2">
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              {mode === 'signin' ? 'Enter the system' : 'Initialize account'}
            </span>
            {/* Light sweep across the CTA */}
            <span className="auth-cta-sweep pointer-events-none absolute inset-y-0 w-1/3"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)' }} />
          </button>
          </div>
        </form>

        {/* Divider */}
        <div className="relative z-10 mx-auto my-3 flex w-full max-w-lg items-center gap-3 sm:my-4">
          <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <span className="font-mono text-[0.6rem] uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.2)' }}>or</span>
          <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.06)' }} />
        </div>

        <div className="auth-alt-in relative z-10 mx-auto w-full max-w-lg space-y-2">
          <Button variant="ghost" className="w-full" onClick={handleGoogle} icon={<Chrome className="h-4 w-4" />}>
            Continue with Google
          </Button>
          <Button variant="ghost" className="w-full" onClick={enterGuestMode}>
            Enter as guest
          </Button>
        </div>

        {/* Footer trust badge */}
        <div className="auth-foot-in relative z-10 mt-4 flex items-center justify-center gap-1.5 sm:mt-5">
          <ShieldCheck className="h-3 w-3" style={{ color: 'rgba(34,211,238,0.5)' }} />
          <span className="font-mono text-[0.6rem]" style={{ color: 'rgba(255,255,255,0.2)' }}>
            Your workspace is private and encrypted
          </span>
        </div>
        </div>
      </div>
    </div>
  );
}
