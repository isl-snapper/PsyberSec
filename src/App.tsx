import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { TopNav } from '@/components/layout/TopNav';
const AuthPage = lazy(() => import('@/pages/auth/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CodeVulnPage = lazy(() => import('@/pages/detectors/CodeVulnPage').then((m) => ({ default: m.CodeVulnPage })));
const JobOfferPage = lazy(() => import('@/pages/detectors/JobOfferPage').then((m) => ({ default: m.JobOfferPage })));
const ScamMessagePage = lazy(() => import('@/pages/detectors/ScamMessagePage').then((m) => ({ default: m.ScamMessagePage })));
const FileSafetyPage = lazy(() => import('@/pages/files/FileSafetyPage').then((m) => ({ default: m.FileSafetyPage })));
const MetadataCleanerPage = lazy(() => import('@/pages/files/MetadataCleanerPage').then((m) => ({ default: m.MetadataCleanerPage })));
const ReconPage = lazy(() => import('@/pages/recon/ReconPage').then((m) => ({ default: m.ReconPage })));
const SpeedTestPage = lazy(() => import('@/pages/wifi/SpeedTestPage').then((m) => ({ default: m.SpeedTestPage })));
const WifiSafetyPage = lazy(() => import('@/pages/wifi/WifiSafetyPage').then((m) => ({ default: m.WifiSafetyPage })));
const VaultPage = lazy(() => import('@/pages/vault/VaultPage'));
import { useAuthStore } from '@/lib/auth-store';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isHostedDeployment } from '@/lib/deployment';

function PsyWorkspace() {
  const { session, loading, guest, initialize } = useAuthStore();

  useEffect(() => {
    if (isSupabaseConfigured) initialize();
  }, [initialize]);

  if (isSupabaseConfigured && loading) {
    return (
      <div className="grid min-h-[calc(100vh-3.5rem)] place-items-center bg-void">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet/30 border-t-violet" />
      </div>
    );
  }

  if (!session && !guest) return <AuthPage />;

  return (
    <AppShell>
      <Suspense fallback={<div className="grid min-h-[calc(100vh-3.5rem)] place-items-center bg-void"><div className="h-7 w-7 animate-spin rounded-full border-2 border-violet/30 border-t-violet" /></div>}>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/scam-message" element={<ScamMessagePage />} />
        <Route path="/code-vuln" element={<CodeVulnPage />} />
        <Route path="/job-offer" element={<JobOfferPage />} />
        <Route path="/file-safety" element={<FileSafetyPage />} />
        <Route path="/metadata-cleaner" element={<MetadataCleanerPage />} />
        <Route path="/wifi-safety" element={isHostedDeployment ? <Navigate to="/psy" replace /> : <WifiSafetyPage />} />
        <Route path="/speed-test" element={isHostedDeployment ? <Navigate to="/psy" replace /> : <SpeedTestPage />} />
        <Route path="/recon" element={<ReconPage />} />
        <Route path="/vault" element={<VaultPage />} />
        <Route path="*" element={<Navigate to="/psy" replace />} />
      </Routes>
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--void)]">
      <TopNav />
      <div className="flex-1">
        <Suspense fallback={<div className="grid min-h-[calc(100vh-3.5rem)] place-items-center bg-void"><div className="h-7 w-7 animate-spin rounded-full border-2 border-violet/30 border-t-violet" /></div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/psy" replace />} />
          <Route path="/psy/*" element={<PsyWorkspace />} />
          <Route path="/settings" element={<Navigate to="/psy" replace />} />
          <Route path="/browser" element={<Navigate to="/psy" replace />} />

          {/* Redirect legacy direct tool routes into /psy/* */}
          <Route path="/scam-message" element={<Navigate to="/psy/scam-message" replace />} />
          <Route path="/code-vuln" element={<Navigate to="/psy/code-vuln" replace />} />
          <Route path="/job-offer" element={<Navigate to="/psy/job-offer" replace />} />
          <Route path="/file-safety" element={<Navigate to="/psy/file-safety" replace />} />
          <Route path="/metadata-cleaner" element={<Navigate to="/psy/metadata-cleaner" replace />} />
          <Route path="/wifi-safety" element={<Navigate to="/psy/wifi-safety" replace />} />
          <Route path="/speed-test" element={<Navigate to="/psy/speed-test" replace />} />
          <Route path="/recon" element={<Navigate to="/psy/recon" replace />} />
          <Route path="/vault" element={<Navigate to="/psy/vault" replace />} />

          <Route path="*" element={<Navigate to="/psy" replace />} />
        </Routes>
        </Suspense>
      </div>
    </div>
  );
}
