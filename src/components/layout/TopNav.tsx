import { NavLink } from 'react-router-dom';
import { Home, ShieldAlert, Settings, Globe } from 'lucide-react';
import { PsyberLogo } from '@/components/cyber/PsyberLogo';
import { clsx } from '@/lib/clsx';

const TOP_NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/psy', label: 'PSYBERSEC', icon: ShieldAlert, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: true },
  { to: '/browser', label: 'PsyBrowser', icon: Globe, end: true },
] as const;

export function TopNav() {
  return (
    <header className="sticky top-0 z-40 h-14 shrink-0 border-b border-white/[0.08] bg-[#04030a]/85 backdrop-blur-xl">
      {/* Subtle top hairline spectrum */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(239,68,68,0.45) 28%, rgba(139,92,246,0.65) 55%, rgba(34,211,238,0.5) 80%, transparent 95%)',
        }}
      />

      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand mark */}
        <NavLink to="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-violet/35 bg-[#0b0916] shadow-[0_0_16px_-4px_rgba(34,211,238,0.55)] transition-transform duration-200 group-hover:scale-105">
            <PsyberLogo className="h-6 w-6" />
          </div>
          <span className="hidden font-display text-base font-semibold tracking-tight text-white sm:inline">
            Psyber<span className="text-violet-soft">Sec</span>
          </span>
        </NavLink>

        {/* Four top-level navigation buttons */}
        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          {TOP_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => {
            const isPsy = to === '/psy';
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  clsx(
                    'group relative flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-all duration-200 sm:px-3.5',
                    isActive
                      ? isPsy
                        ? 'border-red-500/45 bg-red-500/10 text-white shadow-[0_0_18px_-4px_rgba(239,68,68,0.55)]'
                        : 'border-violet/45 bg-violet/15 text-white shadow-[0_0_18px_-4px_rgba(139,92,246,0.6)]'
                      : 'border-transparent bg-transparent text-white/60 hover:border-white/10 hover:bg-white/[0.04] hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={clsx(
                        'h-3.5 w-3.5 shrink-0 transition-colors',
                        isActive
                          ? isPsy
                            ? 'text-red-400'
                            : 'text-cyan'
                          : isPsy
                            ? 'text-red-400/60 group-hover:text-red-400'
                            : 'text-white/45 group-hover:text-white/80',
                      )}
                    />
                    <span>{label}</span>
                    {isPsy && (
                      <span
                        className="hidden h-1.5 w-1.5 rounded-full bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.9)] sm:inline-block"
                        aria-hidden
                      />
                    )}
                    {isActive && (
                      <span
                        className={clsx(
                          'absolute inset-x-2 -bottom-[9px] h-[2px] rounded-full',
                          isPsy
                            ? 'bg-gradient-to-r from-red-500 via-violet to-cyan'
                            : 'bg-gradient-to-r from-violet to-cyan',
                        )}
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Right tactical status indicator */}
        <div className="hidden items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-white/35 lg:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan" />
          <span>Defense Grid Online</span>
        </div>
      </div>
    </header>
  );
}
