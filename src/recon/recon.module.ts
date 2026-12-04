import { Module } from '@nestjs/common';
import { WhoisService } from './whois.service';
import { DnsLookupService } from './dns-lookup.service';
import { SslInspectorService } from './ssl-inspector.service';
import { SecurityHeadersService } from './security-headers.service';
import { ReconController } from './recon.controller';

// All four checks (WHOIS, DNS, SSL chain, security headers) are independent
// of each other and run in parallel by the controller — a failure in one
// (e.g. WHOIS server timeout, which is common and not unusual) should never
// block the other three from returning their results.

@Module({
  controllers: [ReconController],
  providers: [WhoisService, DnsLookupService, SslInspectorService, SecurityHeadersService],
})
export class ReconModule {}
