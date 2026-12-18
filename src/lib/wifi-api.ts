import { apiRequest } from '@/lib/api-client';

// Assumes apiFetch(path, init?) returns a standard fetch Response, matching
// the project's existing shared API helper.

export type WifiSecurity = 'open' | 'wep' | 'wpa' | 'wpa2' | 'wpa3' | 'unknown';

export interface WifiNetwork {
  ssid: string;
  bssid: string | null;
  signalPercent: number | null;
  channel: number | null;
  band?: string | null;
  radioType?: string | null;
  authentication?: string | null;
  cipher?: string | null;
  rxMbps?: number | null;
  txMbps?: number | null;
  interfaceName?: string | null;
  localIp?: string | null;
  ipv6?: string | null;
  subnetMask?: string | null;
  dnsServers?: string[];
  security: WifiSecurity;
  isCurrentConnection: boolean;
}

export type FindingSeverity = 'info' | 'suspicious' | 'dangerous';

export interface WifiFinding {
  severity: FindingSeverity;
  label: string;
  detail: string;
}

export interface WifiSafetyResponse {
  networks: WifiNetwork[];
  findings: WifiFinding[];
}

export async function fetchWifiSafety(): Promise<WifiSafetyResponse> {
  const res = await apiRequest('/wifi/safety/check');
  if (!res.ok) {
    throw new Error(`Wi-Fi safety check failed (${res.status})`);
  }
  return res.json();
}

// The speed-test response shape isn't fully specified by the project spec.
// Only fields we actually need are typed; everything is parsed defensively
// below so an unexpected backend shape never crashes the page.
export interface SpeedTestResult {
  downloadMbps: number | null;
  uploadMbps: number | null;
  pingMs: number | null;
  jitterMs: number | null;
  signalPercent: number | null;
  correlationNote: string | null;
}

function toNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

// Tolerant parser: field names for the measurements aren't in the spec, so
// a few likely aliases are accepted per field instead of assuming one exact
// shape. Keep this uncertainty localized here, not in the page component.
export function parseSpeedTestResponse(raw: unknown): SpeedTestResult {
  const data = (raw ?? {}) as Record<string, unknown>;
  return {
    downloadMbps: toNumberOrNull(data.downloadMbps ?? data.download ?? data.downloadSpeedMbps),
    uploadMbps: toNumberOrNull(data.uploadMbps ?? data.upload ?? data.uploadSpeedMbps),
    pingMs: toNumberOrNull(data.pingMs ?? data.latencyMs ?? data.ping),
    jitterMs: toNumberOrNull(data.jitterMs ?? data.jitter),
    signalPercent: toNumberOrNull(data.signalPercent),
    correlationNote: typeof data.correlationNote === 'string' ? data.correlationNote : null,
  };
}

export async function runSpeedTest(): Promise<SpeedTestResult> {
  const res = await apiRequest('/wifi/speed-test/run');
  if (!res.ok) {
    throw new Error(`Speed test failed (${res.status})`);
  }
  const raw = await res.json();
  return parseSpeedTestResponse(raw);
}
