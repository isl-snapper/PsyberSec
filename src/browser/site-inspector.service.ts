import { Injectable } from '@nestjs/common';
import { connect, type TLSSocket } from 'node:tls';
import { assertSafeTarget } from './ssrf-guard';
import { createDohLookup, getDohDispatcher, resolveHost } from './doh-resolver';
import type { DnsMode } from './browser.types';
import type {
  CertificateInfo,
  SecurityHeaderFinding,
  SiteInspectionResult,
} from './site-inspector.types';

const SECURITY_HEADERS = [
  'strict-transport-security',
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'permissions-policy',
];

function isHomographSuspicious(hostname: string): boolean {
  return hostname.split('.').some((label) => label.startsWith('xn--'));
}

function inspectCertificate(hostname: string, dnsMode: DnsMode): Promise<CertificateInfo> {
  return new Promise((resolve) => {
    const dohLookup = dnsMode !== 'off' ? createDohLookup(dnsMode) : undefined;
    const socket: TLSSocket = connect(
      {
        host: hostname,
        port: 443,
        servername: hostname,
        timeout: 8000,
        rejectUnauthorized: false,
        ...(dohLookup ? { lookup: dohLookup as never } : {}),
      },
      () => {
        const cert = socket.getPeerCertificate();
        const authorized = socket.authorized;
        socket.end();

        if (!cert || Object.keys(cert).length === 0) {
          resolve({ valid: false, error: 'No certificate presented.' });
          return;
        }

        const validTo = cert.valid_to ? new Date(cert.valid_to) : null;
        const daysRemaining = validTo
          ? Math.floor((validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : undefined;
        const issuer = cert.issuer?.O ?? cert.issuer?.CN;

        resolve({
          valid: authorized,
          issuer: Array.isArray(issuer) ? issuer[0] : issuer,
          validFrom: cert.valid_from,
          validTo: cert.valid_to,
          daysRemaining,
        });
      },
    );

    socket.on('error', (err: Error) => resolve({ valid: false, error: err.message }));
    socket.on('timeout', () => {
      socket.destroy();
      resolve({ valid: false, error: 'Connection timed out.' });
    });
  });
}

@Injectable()
export class SiteInspectorService {
  async inspect(rawUrl: string, dnsMode: DnsMode = 'off'): Promise<SiteInspectionResult> {
    const target = await assertSafeTarget(rawUrl, dnsMode);
    const hostname = target.hostname;

    let addresses: string[] = [];
    try {
      const records = await resolveHost(hostname, dnsMode);
      addresses = records.map((r) => r.address);
    } catch {
      addresses = [];
    }

    let headerFindings: SecurityHeaderFinding[] = SECURITY_HEADERS.map((header) => ({
      header,
      present: false,
    }));
    try {
      const dispatcher = getDohDispatcher(dnsMode);
      const res = await fetch(target.toString(), {
        method: 'HEAD',
        redirect: 'follow',
        ...(dispatcher ? { dispatcher } : {}),
      } as RequestInit);
      headerFindings = SECURITY_HEADERS.map((header) => ({
        header,
        present: res.headers.has(header),
      }));
    } catch {
      // leave the all-false findings in place if the HEAD request fails
    }
    const headerScore = headerFindings.filter((f) => f.present).length;

    const certificate: CertificateInfo =
      target.protocol === 'https:'
        ? await inspectCertificate(hostname, dnsMode)
        : { valid: false, error: 'Not served over HTTPS.' };

    return {
      url: target.toString(),
      hostname,
      addresses,
      homographWarning: isHomographSuspicious(hostname),
      headerScore,
      headerMax: SECURITY_HEADERS.length,
      headerFindings,
      certificate,
    };
  }
}
