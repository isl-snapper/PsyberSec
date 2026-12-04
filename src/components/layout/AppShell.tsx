import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { GlobalCanvas } from '@/components/canvas/GlobalCanvas';
import { useAppearance } from '@/lib/appearance-store';

export function AppShell({ children }: { children: ReactNode }) {
  const theme = useAppearance((s) => s.theme);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Apply theme class to <html> only while inside the PsyberSec workspace
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-bright', theme === 'bright');
    root.classList.toggle('theme-dark', theme === 'dark');
    return () => {
      root.classList.remove('theme-bright');
      root.classList.add('theme-dark');
    };
  }, [theme]);

  return (
    <div className="scanlines grain min-h-[calc(100vh-3.5rem)] bg-[var(--void)]">
      {/* Global animated canvas — fixed behind all content */}
      <GlobalCanvas />

      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((collapsed) => !collapsed)} />
      <MobileNav />
      <main className={`relative z-10 transition-[padding-left] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[padding-left] ${sidebarCollapsed ? 'md:pl-20' : 'md:pl-64'}`}>
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">{children}</div>
      </main>
    </div>
  );
}
