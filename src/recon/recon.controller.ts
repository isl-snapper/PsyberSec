import { Controller, Get, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { RateLimit } from '../common/rate-limit.guard';
import { WhoisService } from './whois.service';
import { DnsLookupService } from './dns-lookup.service';
import { SslInspectorService } from './ssl-inspector.service';
import { SecurityHeadersService } from './security-headers.service';

function normalizeDomain(input: string): { domain: string; url: string } {
  const trimmed = input.trim();
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withScheme);
  return { domain: url.hostname, url: withScheme };
}

@Controller('recon')
export class ReconController {
  constructor(
    private readonly whois: WhoisService,
    private readonly dnsLookup: DnsLookupService,
    private readonly sslInspector: SslInspectorService,
    private readonly securityHeaders: SecurityHeadersService,
  ) {}

  @Get('lookup')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 15 }))
  async lookup(@Query('target') target: string) {
    if (!target || target.trim().length === 0) {
      throw new BadRequestException('Provide a domain or URL via ?target=');
    }

    const { domain, url } = normalizeDomain(target);

    // Every check runs independently and in parallel — a slow/failing
    // WHOIS server (common) should never block the other three results.
    const [whoisResult, dnsResult, sslResult, headersResult] = await Promise.all([
      this.whois.lookup(domain),
      this.dnsLookup.lookup(domain),
      this.sslInspector.inspect(domain),
      this.securityHeaders.check(url),
    ]);

    return {
      domain,
      whois: whoisResult,
      dns: dnsResult,
      ssl: sslResult,
      headers: headersResult,
    };
  }
}
