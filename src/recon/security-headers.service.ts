import { Injectable } from '@nestjs/common';

// Checks a site's HTTP response for the well-known set of security-relevant
// headers (the same categories tools like securityheaders.com grade against
// — confirmed as the right reference point during research). Implemented
// directly with fetch() rather than a wrapped dependency, since this is
// genuinely simple: fetch the headers, check which known-good ones are
// present or absent.

interface HeaderCheck {
  header: string;
  present: boolean;
  value: string | null;
  recommendation: string;
}

export interface SecurityHeadersResult {
  reachable: boolean;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  checks: HeaderCheck[];
  error?: string;
}

const CHECKED_HEADERS: { header: string; recommendation: string; weight: number }[] = [
  {
    header: 'strict-transport-security',
    recommendation: 'Forces browsers to use HTTPS, preventing downgrade attacks.',
    weight: 3,
  },
  {
    header: 'content-security-policy',
    recommendation: 'Restricts which scripts/resources can run, mitigating XSS attacks.',
    weight: 3,
  },
  {
    header: 'x-content-type-options',
    recommendation: 'Prevents browsers from guessing (and misinterpreting) file types.',
    weight: 2,
  },
  {
    header: 'x-frame-options',
    recommendation: 'Prevents the page from being embedded in a malicious iframe (clickjacking).',
    weight: 2,
  },
  {
    header: 'referrer-policy',
    recommendation: 'Controls how much referrer information leaks to other sites.',
    weight: 1,
  },
  {
    header: 'permissions-policy',
    recommendation: 'Restricts which browser features (camera, mic, location) the page can use.',
    weight: 1,
  },
];

const TOTAL_WEIGHT = CHECKED_HEADERS.reduce((sum, h) => sum + h.weight, 0);

@Injectable()
export class SecurityHeadersService {
  async check(url: string): Promise<SecurityHeadersResult> {
    try {
      const res = await fetch(url, { method: 'GET', redirect: 'follow' });
      const checks: HeaderCheck[] = CHECKED_HEADERS.map(({ header, recommendation }) => ({
        header,
        present: res.headers.has(header),
        value: res.headers.get(header),
        recommendation,
      }));

      const earnedWeight = CHECKED_HEADERS.reduce(
        (sum, h, i) => sum + (checks[i].present ? h.weight : 0),
        0,
      );
      const grade = this.weightToGrade(earnedWeight / TOTAL_WEIGHT);

      return { reachable: true, grade, checks };
    } catch (err) {
      return {
        reachable: false,
        grade: 'F',
        checks: [],
        error: err instanceof Error ? err.message : 'Could not reach this URL.',
      };
    }
  }

  private weightToGrade(ratio: number): SecurityHeadersResult['grade'] {
    if (ratio >= 0.9) return 'A';
    if (ratio >= 0.7) return 'B';
    if (ratio >= 0.5) return 'C';
    if (ratio >= 0.25) return 'D';
    return 'F';
  }
}
