import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquareWarning,
  Code2,
  Briefcase,
  FileScan,
  ImageOff,
  Wifi,
  Gauge,
  Radar,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from 'lucide-react';
import { PsyberLogo } from '@/components/cyber/PsyberLogo';
import { useAuthStore } from '@/lib/auth-store';
import { clsx } from '@/lib/clsx';
import { isHostedDeployment } from '@/lib/deployment';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/psy', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Threat Detection',
    items: [
      { to: '/psy/scam-message', label: 'Scam Messages', icon: MessageSquareWarning },
      { to: '/psy/code-vuln', label: 'Code Vulnerabilities', icon: Code2 },
      { to: '/psy/job-offer', label: 'Offer Scanner', icon: Briefcase },
    ],
  },
  {
    label: 'File & Network',
    items: [
      { to: '/psy/file-safety', label: 'File Safety', icon: FileScan },
      { to: '/psy/metadata-cleaner', label: 'Metadata Cleaner', icon: ImageOff },
      { to: '/psy/wifi-safety', label: 'Wi-Fi Safety', icon: Wifi },
      { to: '/psy/speed-test', label: 'Speed Test', icon: Gauge },
      { to: '/psy/recon', label: 'Recon Tool', icon: Radar },
    ],
  },
  {
    label: 'Identity',
    items: [{ to: '/psy/vault', label: 'Password Vault', icon: KeyRound }],
  },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const username = typeof user?.user_metadata?.username === 'string'
    ? user.user_metadata.username.trim()
    : '';
  const displayName = username || user?.email || 'Not signed in';

  return (
    <aside className={`fixed top-14 bottom-0 left-0 z-20 hidden flex-col border-r border-white/[0.06] bg-surface/80 backdrop-blur-xl transition-[width] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] md:flex ${collapsed ? 'w-20' : 'w-64'}`}>
      <button
        type="button"
        onClick={onToggle}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        className="absolute -right-3.5 top-7 z-30 flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-surface text-white/55 shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-all duration-200 hover:border-violet/40 hover:text-white active:scale-95"
      >
        {collapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
      </button>

      <div className="flex h-[84px] shrink-0 items-center px-3">
        <div className="flex min-w-0 items-center pl-[10px]">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet/35 bg-[#0b0916] shadow-[0_0_20px_-4px_rgba(34,211,238,0.55)]">
            <PsyberLogo className="h-7 w-7" />
          </div>
          <span className={`overflow-hidden whitespace-nowrap font-display text-lg font-semibold tracking-tight transition-[max-width,opacity,margin] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? 'ml-0 max-w-0 opacity-0' : 'ml-2.5 max-w-40 opacity-100'}`}>
            Psyber<span className="text-violet-soft">Sec</span>
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-3 pb-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className={`overflow-hidden whitespace-nowrap px-3 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-white/30 transition-[max-height,opacity,padding] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? 'max-h-0 pb-0 opacity-0' : 'max-h-6 pb-2 opacity-100'}`}>
              {group.label}
            </p>
            <div className="space-y-0.5">
            {group.items.filter(({ to }) => !isHostedDeployment || (to !== '/psy/wifi-safety' && to !== '/psy/speed-test')).map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/psy'}
                  title={collapsed ? label : undefined}
                  aria-label={label}
                  className={({ isActive }) =>
                    clsx(
                      'group relative flex items-center justify-start rounded-lg py-2.5 pl-[20px] pr-3 text-sm transition-colors duration-150',
                      isActive
                        ? 'bg-violet/10 text-white'
                        : 'text-white/50 hover:bg-white/[0.04] hover:text-white/85',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-gradient-to-b from-violet to-cyan shadow-[0_0_8px_1px_rgba(139,92,246,0.8)]" />
                      )}
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.25 : 1.75} />
                      <span className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? 'ml-0 max-w-0 opacity-0' : 'ml-3 max-w-48 opacity-100'}`}>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <div className="flex items-center justify-start rounded-lg py-2 pl-[14px] pr-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-dim to-cyan-dim font-mono text-[0.65rem] font-semibold text-white">
            {displayName[0]?.toUpperCase() ?? '?'}
          </div>
          <span className={`truncate overflow-hidden whitespace-nowrap font-mono text-xs text-white/50 transition-[max-width,opacity,margin] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? 'ml-0 max-w-0 opacity-0' : 'ml-2.5 max-w-40 opacity-100'}`}>{displayName}</span>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          title={collapsed ? 'Log out' : undefined}
          aria-label="Log out"
          className="group mt-2 flex w-full items-center justify-start rounded-lg border border-transparent py-2.5 pl-[20px] pr-3 text-sm text-white/50 transition-all duration-200 hover:border-rose-400/20 hover:bg-rose-400/[0.07] hover:text-rose-200 active:scale-[0.98]"
        >
          <LogOut className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5" strokeWidth={1.75} />
          <span className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? 'ml-0 max-w-0 opacity-0' : 'ml-3 max-w-48 opacity-100'}`}>Log out</span>
        </button>
      </div>
    </aside>
  );
}
