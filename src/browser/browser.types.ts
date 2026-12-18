export type ProxyResourceType =
  | 'document'
  | 'stylesheet'
  | 'script'
  | 'image'
  | 'font'
  | 'xhr'
  | 'media'
  | 'other';

export type DnsMode = 'off' | 'standard' | 'malware' | 'family';

const VALID_DNS_MODES: ReadonlySet<string> = new Set(['off', 'standard', 'malware', 'family']);

export function parseDnsMode(value: unknown): DnsMode {
  if (typeof value === 'string' && VALID_DNS_MODES.has(value)) {
    return value as DnsMode;
  }
  return 'off';
}

export interface ProxyRequestOptions {
  targetUrl: string;
  method: 'GET' | 'POST';
  body?: string;
  resourceType: ProxyResourceType;
  documentUrl: string;
  allowCookies: boolean;
  blockTrackers: boolean;
  dnsMode: DnsMode;
  sessionId: string;
}

export interface ProxyFetchResult {
  status: number;
  contentType: string;
  body: Buffer;
  trackersBlocked: number;
  cookiesStripped: boolean;
  finalUrl: string;
}

export class ProxyBlockedError extends Error {
  constructor(
    message: string,
    public readonly reason: 'ssrf' | 'scheme' | 'dns',
  ) {
    super(message);
    this.name = 'ProxyBlockedError';
  }
}
