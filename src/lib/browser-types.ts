export type ProxyResourceType =
  | 'document'
  | 'stylesheet'
  | 'script'
  | 'image'
  | 'font'
  | 'xhr'
  | 'media'
  | 'other';

export type TabStatus = 'idle' | 'loading' | 'loaded' | 'blocked' | 'error';

export interface BrowserTab {
  id: string;
  sessionId: string;
  url: string;
  inputValue: string;
  title: string;
  status: TabStatus;
  allowCookies: boolean;
  trackersBlocked: number;
  cookiesStripped: boolean;
  errorMessage?: string;
  history: string[];
  historyIndex: number;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  addedAt: string;
}

export type DnsMode = 'off' | 'standard' | 'malware' | 'family';
export interface BrowserSettings {
  allowCookiesDefault: boolean;
  blockTrackers: boolean;
  dnsMode: DnsMode;
}

// Mirrors app/src/browser/site-inspector.types.ts by hand (Module 3).
// Not shared by import across the frontend/backend boundary — keep both
// in sync manually if either changes.
export interface CertificateInfo {
  valid: boolean;
  issuer?: string;
  validFrom?: string;
  validTo?: string;
  daysRemaining?: number;
  error?: string;
}

export interface SecurityHeaderFinding {
  header: string;
  present: boolean;
}

export interface SiteInspectionResult {
  url: string;
  hostname: string;
  addresses: string[];
  homographWarning: boolean;
  headerScore: number;
  headerMax: number;
  headerFindings: SecurityHeaderFinding[];
  certificate: CertificateInfo;
}
