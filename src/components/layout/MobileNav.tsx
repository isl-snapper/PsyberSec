import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { clsx } from '@/lib/clsx';
import { isHostedDeployment } from '@/lib/deployment';

// Phone-first requirement: hamburger + slide-over drawer, closed by
// default — per the user's own stated app-wide preference. No sidebar
// shown in the default mobile layout.

const FLAT_NAV = [
  { to: '/psy', label: 'Dashboard' },
  { to: '/psy/scam-message', label: 'Scam Messages' },
  { to: '/psy/code-vuln', label: 'Code Vulnerabilities' },
  { to: '/psy/job-offer', label: 'Offer Scanner' },
  { to: '/psy/file-safety', label: 'File Safety' },
  { to: '/psy/metadata-cleaner', label: 'Metadata Cleaner' },
  { to: '/psy/wifi-safety', label: 'Wi-Fi Safety' },
  { to: '/psy/speed-test', label: 'Speed Test' },
  { to: '/psy/recon', label: 'Recon Tool' },
  { to: '/psy/vault', label: 'Password Vault' },
];

export function MobileNav() {
  const [open, setOpen] = useState(false); // closed by default, per user preference

  return (
    <>
      <header className="sticky top-14 z-30 flex items-center justify-between border-b border-white/[0.06] bg-void/90 px-4 py-3 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-white/60">
            PSYBERSEC Modules
          </span>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white/70 active:scale-95"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Slide-over drawer */}
      <div
        className={clsx(
          'fixed inset-0 z-50 transition-opacity duration-300 md:hidden',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div
          className={clsx(
            'absolute inset-y-0 right-0 flex w-[82%] max-w-xs flex-col border-l border-white/10 bg-surface transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            open ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <span className="font-mono text-xs uppercase tracking-wider text-white/40">Navigate</span>
            <button
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/60 active:scale-90"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-3">
            {FLAT_NAV.filter(({ to }) => !isHostedDeployment || (to !== '/psy/wifi-safety' && to !== '/psy/speed-test')).map(({ to, label }, i) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/psy'}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${Math.min(i * 0.03, 0.3)}s` }}
                className={({ isActive }) =>
                  clsx(
                    'glitch-in flex min-h-[44px] items-center rounded-lg px-4 text-sm',
                    isActive ? 'bg-violet/10 text-white' : 'text-white/60',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
