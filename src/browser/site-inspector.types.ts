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
