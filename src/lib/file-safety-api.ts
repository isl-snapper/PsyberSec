import { apiFetch } from './api-client';
import type { RiskLevel } from './theme';
import type { DetectorProvider } from './detectors-api';

export interface FileSafetyVerdict {
  riskLevel: RiskLevel;
  explanation: string;
  hashes: { sha256: string; sha1: string; md5: string };
  staticAnalysis: {
    detectedFileKind: string;
    fileSizeBytes: number;
    entropy: number;
    findings: { severity: 'info' | 'suspicious' | 'dangerous'; label: string; detail: string }[];
  };
  virusTotal: {
    found: boolean;
    maliciousCount?: number;
    totalEngines?: number;
    rateLimited?: boolean;
  };
  matchedPatterns: string[];
}

export async function checkFileSafety(
  file: File,
  provider: DetectorProvider,
  modelId: string,
): Promise<FileSafetyVerdict> {
  const form = new FormData();
  form.append('file', file);
  form.append('provider', provider);
  form.append('modelId', modelId);
  return apiFetch<FileSafetyVerdict>('/detectors/file-safety/check', { method: 'POST', body: form });
}

export async function inspectMetadata(file: File): Promise<{ fileName: string; metadata: Record<string, unknown> }> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch('/tools/metadata-cleaner/inspect', { method: 'POST', body: form });
}

export async function cleanMetadata(file: File): Promise<Blob> {
  const { data } = await (await import('./supabase')).supabase.auth.getSession();
  const token = data.session?.access_token;
  const form = new FormData();
  form.append('file', file);
  const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';
  const res = await fetch(`${API_BASE}/tools/metadata-cleaner/clean`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) throw new Error('Could not clean this file.');
  return res.blob();
}
