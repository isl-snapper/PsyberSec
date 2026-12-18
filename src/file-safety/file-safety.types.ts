export interface FileHashes {
  sha256: string;
  sha1: string;
  md5: string;
}

export interface StaticAnalysisFinding {
  severity: 'info' | 'suspicious' | 'dangerous';
  label: string;
  detail: string;
}

export interface StaticAnalysisReport {
  detectedFileKind: string; // e.g. "PE executable", "OOXML document (macro-enabled)", "unknown"
  fileSizeBytes: number;
  entropy: number; // 0-8 bits/byte; high values suggest packing/encryption
  findings: StaticAnalysisFinding[];
}

export interface VirusTotalLookupResult {
  found: boolean;
  maliciousCount?: number;
  suspiciousCount?: number;
  harmlessCount?: number;
  totalEngines?: number;
  reputation?: number;
  lastAnalysisDate?: string;
  /** True if VT's free-tier rate limit was hit and this lookup was skipped. */
  rateLimited?: boolean;
}

export interface FileSafetyVerdict {
  riskLevel: 'safe' | 'suspicious' | 'dangerous';
  explanation: string;
  hashes: FileHashes;
  staticAnalysis: StaticAnalysisReport;
  virusTotal: VirusTotalLookupResult;
  matchedPatterns: string[];
}
