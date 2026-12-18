import { apiRequest } from '@/lib/api-client';

// The backend's recon response shape isn't fully specified by the project
// spec. Every section is treated as independently optional/failable, and
// all "unknown shape" tolerance is localized here so the page can work
// against a clean, safe type and stay resilient to partial responses.

export type ReconSectionStatus = 'ok' | 'failed' | 'unavailable';

export interface ReconSection<T> {
  status: ReconSectionStatus;
  data: T | null;
  error: string | null;
}

export interface WhoisData {
  registrar: string | null;
  createdDate: string | null;
  expiresDate: string | null;
  nameServers: string[];
}

export interface DnsData {
  a: string[];
  aaaa: string[];
  mx: string[];
  ns: string[];
  txt: string[];
}

export interface SslData {
  issuer: string | null;
  validTo: string | null;
  daysRemaining: number | null;
  valid: boolean | null;
}

export interface SecurityHeadersData {
  hsts: boolean | null;
  csp: boolean | null;
  xContentTypeOptions: boolean | null;
  xFrameOptions: boolean | null;
  referrerPolicy: boolean | null;
  permissionsPolicy: boolean | null;
  grade: string | null;
}

export interface ReconResult {
  target: string;
  whois: ReconSection<WhoisData>;
  dns: ReconSection<DnsData>;
  ssl: ReconSection<SslData>;
  headers: ReconSection<SecurityHeadersData>;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === 'string');
  }
  if (typeof value === 'string' && value.trim()) {
    return value.split(/[\s,]+/).filter(Boolean);
  }
  return [];
}

function asStringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function asBoolOrNull(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseSection<T>(
  raw: unknown,
  parseData: (data: Record<string, unknown>) => T,
): ReconSection<T> {
  if (!raw || typeof raw !== 'object') {
    return { status: 'unavailable', data: null, error: null };
  }
  const section = raw as Record<string, unknown>;
  const failed =
    section.status === 'failed' ||
    section.status === 'error' ||
    section.available === false ||
    section.reachable === false ||
    typeof section.error === 'string';

  if (failed) {
    return {
      status: 'failed',
      data: null,
      error: typeof section.error === 'string' ? section.error : 'This section could not be retrieved.',
    };
  }

  const payload = (section.data ?? section) as Record<string, unknown>;
  try {
    return { status: 'ok', data: parseData(payload), error: null };
  } catch {
    return { status: 'failed', data: null, error: 'Received an unexpected response for this section.' };
  }
}

export function parseReconResponse(raw: unknown, target: string): ReconResult {
  const data = (raw ?? {}) as Record<string, unknown>;

  const whois = parseSection<WhoisData>(data.whois, (d) => ({
    registrar: asStringOrNull(d.registrar),
    createdDate: asStringOrNull(d.createdDate ?? d.creationDate ?? d.created),
    expiresDate: asStringOrNull(d.expiresDate ?? d.expirationDate ?? d.registrarRegistrationExpirationDate ?? d.expires),
    nameServers: asStringArray(d.nameServers ?? d.nameservers),
  }));

  const dns = parseSection<DnsData>(data.dns, (d) => ({
    a: asStringArray(d.a ?? d.A),
    aaaa: asStringArray(d.aaaa ?? d.AAAA),
    mx: Array.isArray(d.mx ?? d.MX)
      ? ((d.mx ?? d.MX) as unknown[]).map((entry) => {
          if (typeof entry === 'string') return entry;
          if (entry && typeof entry === 'object') {
            const mx = entry as Record<string, unknown>;
            return typeof mx.exchange === 'string' ? mx.exchange : '';
          }
          return '';
        }).filter(Boolean)
      : [],
    ns: asStringArray(d.ns ?? d.NS),
    txt: Array.isArray(d.txt ?? d.TXT)
      ? ((d.txt ?? d.TXT) as unknown[]).map((entry) =>
          Array.isArray(entry) ? entry.join('') : typeof entry === 'string' ? entry : '',
        ).filter(Boolean)
      : [],
  }));

  const ssl = parseSection<SslData>(data.ssl ?? data.tls, (d) => {
    const chain = Array.isArray(d.chain) ? d.chain : [];
    const leaf = chain[0] && typeof chain[0] === 'object'
      ? chain[0] as Record<string, unknown>
      : d;
    return {
      issuer: asStringOrNull(leaf.issuer),
      validTo: asStringOrNull(leaf.validTo),
      daysRemaining: asNumberOrNull(leaf.daysUntilExpiry ?? d.daysRemaining),
      valid: asBoolOrNull(d.valid) ?? (d.reachable === true && chain.length > 0),
    };
  });

  const headers = parseSection<SecurityHeadersData>(data.headers ?? data.securityHeaders, (d) => {
    const checks = Array.isArray(d.checks) ? d.checks : [];
    const byName = new Map<string, boolean>();
    for (const check of checks) {
      if (check && typeof check === 'object') {
        const item = check as Record<string, unknown>;
        if (typeof item.header === 'string' && typeof item.present === 'boolean') {
          byName.set(item.header.toLowerCase(), item.present);
        }
      }
    }
    return {
      hsts: asBoolOrNull(d.hsts) ?? byName.get('strict-transport-security') ?? null,
      csp: asBoolOrNull(d.csp) ?? byName.get('content-security-policy') ?? null,
      xContentTypeOptions: asBoolOrNull(d.xContentTypeOptions) ?? byName.get('x-content-type-options') ?? null,
      xFrameOptions: asBoolOrNull(d.xFrameOptions) ?? byName.get('x-frame-options') ?? null,
      referrerPolicy: asBoolOrNull(d.referrerPolicy) ?? byName.get('referrer-policy') ?? null,
      permissionsPolicy: asBoolOrNull(d.permissionsPolicy) ?? byName.get('permissions-policy') ?? null,
      grade: asStringOrNull(d.grade),
    };
  });

  return { target, whois, dns, ssl, headers };
}

export async function fetchRecon(target: string): Promise<ReconResult> {
  const params = new URLSearchParams({ target });
  const res = await apiRequest(`/recon/lookup?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Recon lookup failed (${res.status})`);
  }
  const raw = await res.json();
  return parseReconResponse(raw, target);
}
