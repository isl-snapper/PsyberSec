import { Injectable, Logger } from '@nestjs/common';
import type { VirusTotalLookupResult } from './file-safety.types';

// Hash-only lookups against VirusTotal's public API v3 — we send ONLY the
// SHA-256 hash, never the file's actual bytes. This means:
//   1. The file's content never leaves the device/server boundary at all
//      (consistent with the project's local-first principle for scanned
//      content — see GUARD_PROJECT_SPEC.md).
//   2. We stay well within VirusTotal's free tier (500 lookups/day, 4/min),
//      since a hash lookup is a single lightweight GET, not a file upload.
//
// IMPORTANT, confirmed directly during research for this module: VirusTotal's
// Public API terms explicitly prohibit commercial use. That's fine for this
// semester project, but worth flagging plainly in the report (see
// README_MODULE_3.md) and revisiting if this ever became the "real product"
// version — a commercial deployment would need VT's paid Premium API, a
// different hash-reputation provider, or to drop this feature.
//
// This service NEVER throws on a VT failure — a security tool should degrade
// gracefully (report what it found via static analysis, note that the
// reputation check was unavailable) rather than fail the whole scan because
// one external, rate-limited, best-effort data source was unreachable.

const VT_BASE_URL = 'https://www.virustotal.com/api/v3';

// Free tier: 4 requests/minute. This in-memory limiter is process-local and
// resets on restart — fine for this project's single-instance local scope
// (same caveat as Module 1's rate-limit.guard.ts), NOT something to rely on
// if this were ever deployed across multiple instances.
const requestTimestamps: number[] = [];
const MAX_REQUESTS_PER_MINUTE = 4;

function withinFreeTierLimit(): boolean {
  const now = Date.now();
  const oneMinuteAgo = now - 60_000;
  while (requestTimestamps.length && requestTimestamps[0] < oneMinuteAgo) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= MAX_REQUESTS_PER_MINUTE) {
    return false;
  }
  requestTimestamps.push(now);
  return true;
}

@Injectable()
export class VirusTotalService {
  private readonly logger = new Logger(VirusTotalService.name);

  async lookupHash(apiKey: string, sha256: string): Promise<VirusTotalLookupResult> {
    if (!withinFreeTierLimit()) {
      this.logger.warn('VirusTotal free-tier rate limit reached; skipping this lookup.');
      return { found: false, rateLimited: true };
    }

    try {
      const res = await fetch(`${VT_BASE_URL}/files/${sha256}`, {
        headers: { 'x-apikey': apiKey },
      });

      if (res.status === 404) {
        // Not an error — VirusTotal simply has no record of this file. For
        // a brand-new or very obscure file, that's expected and not itself
        // suspicious; static analysis still applies its own checks.
        return { found: false };
      }
      if (!res.ok) {
        this.logger.warn(`VirusTotal lookup failed with status ${res.status}`);
        return { found: false };
      }

      const data = await res.json();
      const stats = data?.data?.attributes?.last_analysis_stats ?? {};
      const malicious = stats.malicious ?? 0;
      const suspicious = stats.suspicious ?? 0;
      const harmless = stats.harmless ?? 0;
      const totalEngines =
        malicious + suspicious + harmless + (stats.undetected ?? 0) + (stats.timeout ?? 0);

      return {
        found: true,
        maliciousCount: malicious,
        suspiciousCount: suspicious,
        harmlessCount: harmless,
        totalEngines,
        reputation: data?.data?.attributes?.reputation,
        lastAnalysisDate: data?.data?.attributes?.last_analysis_date
          ? new Date(data.data.attributes.last_analysis_date * 1000).toISOString()
          : undefined,
      };
    } catch (err) {
      this.logger.warn(`VirusTotal lookup threw: ${err instanceof Error ? err.message : err}`);
      return { found: false };
    }
  }
}
