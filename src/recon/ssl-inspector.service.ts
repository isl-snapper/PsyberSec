import { Injectable, BadGatewayException } from '@nestjs/common';
import { connect, type TLSSocket, type DetailedPeerCertificate } from 'node:tls';

// Uses Node's BUILT-IN tls module to connect and inspect the certificate
// chain directly — no dependency needed. Same transparency rationale as
// dns-lookup.service.ts: this is standard Node, not a wrapped third-party
// implementation.

export interface CertificateInfo {
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  daysUntilExpiry: number;
  subjectAltNames: string[];
  isSelfSigned: boolean;
}

export interface SslInspectionResult {
  reachable: boolean;
  chain: CertificateInfo[];
  error?: string;
}

@Injectable()
export class SslInspectorService {
  async inspect(hostname: string, port: number = 443): Promise<SslInspectionResult> {
    return new Promise((resolve) => {
      const socket: TLSSocket = connect(
        { host: hostname, port, servername: hostname, timeout: 8000 },
        () => {
          const chain: CertificateInfo[] = [];
          let cert: DetailedPeerCertificate | undefined = socket.getPeerCertificate(true);
          const seen = new Set<string>();

          // getPeerCertificate(true) returns the leaf cert with an
          // `.issuerCertificate` link, walking up to the root — we follow
          // that chain manually, guarding against the self-referencing
          // root cert (which points to itself) with a `seen` set to avoid
          // an infinite loop.
          while (cert && Object.keys(cert).length > 0) {
            const fingerprint = cert.fingerprint;
            if (seen.has(fingerprint)) break;
            seen.add(fingerprint);

            chain.push(this.toCertificateInfo(cert));

            if (cert.issuerCertificate && cert.issuerCertificate.fingerprint !== fingerprint) {
              cert = cert.issuerCertificate;
            } else {
              break;
            }
          }

          socket.end();
          resolve({ reachable: true, chain });
        },
      );

      socket.on('error', (err) => {
        resolve({ reachable: false, chain: [], error: err.message });
      });
      socket.on('timeout', () => {
        socket.destroy();
        resolve({ reachable: false, chain: [], error: 'Connection timed out.' });
      });
    });
  }

  private toCertificateInfo(cert: DetailedPeerCertificate): CertificateInfo {
    const validTo = new Date(cert.valid_to);
    const daysUntilExpiry = Math.round((validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return {
      subject: this.nameValue(cert.subject?.CN),
      issuer: this.nameValue(cert.issuer?.CN),
      validFrom: cert.valid_from,
      validTo: cert.valid_to,
      daysUntilExpiry,
      subjectAltNames: cert.subjectaltname?.split(', ').map((s) => s.replace(/^DNS:/, '')) ?? [],
      isSelfSigned: this.nameValue(cert.subject?.CN) === this.nameValue(cert.issuer?.CN),
    };
  }

  private nameValue(value: string | string[] | undefined): string {
    return Array.isArray(value) ? value.join(', ') : value ?? 'unknown';
  }
}
