import { Injectable, Logger } from '@nestjs/common';
// whois-json: a maintained wrapper around the long-standing `whois` npm
// package, returning structured camelCased data instead of raw WHOIS
// server text — confirmed during research as the right tool here rather
// than hand-rolling the raw WHOIS protocol (which varies its referral
// server per TLD and isn't worth reimplementing for this project's scope).
import whois from 'whois-json';

export interface WhoisResult {
  available: boolean;
  registrar?: string;
  creationDate?: string;
  expirationDate?: string;
  nameServers?: string;
  error?: string;
}

@Injectable()
export class WhoisService {
  private readonly logger = new Logger(WhoisService.name);

  async lookup(domain: string): Promise<WhoisResult> {
    try {
      const rawResult = await whois(domain, { follow: 3 });
      const result = (Array.isArray(rawResult) ? rawResult[0] : rawResult) as Record<string, unknown>;
      return {
        available: true,
        registrar: this.asString(result.registrar),
        creationDate: this.asString(result.creationDate),
        expirationDate: this.asString(result.registrarRegistrationExpirationDate ?? result.expirationDate),
        nameServers: this.asString(result.nameServer),
      };
    } catch (err) {
      // WHOIS servers are frequently slow/rate-limited/inconsistent across
      // TLDs — this is expected often enough that it should degrade
      // gracefully rather than fail the whole recon request.
      this.logger.warn(`WHOIS lookup failed for ${domain}: ${err instanceof Error ? err.message : err}`);
      return { available: false, error: 'WHOIS data unavailable for this domain right now.' };
    }
  }

  private asString(value: unknown): string | undefined {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(String).join(', ');
    return undefined;
  }
}
