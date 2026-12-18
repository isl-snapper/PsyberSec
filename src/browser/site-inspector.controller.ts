import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SiteInspectorService } from './site-inspector.service';
import { ProxyBlockedError, parseDnsMode } from './browser.types';

@Controller('api/browser')
export class SiteInspectorController {
  constructor(private readonly inspector: SiteInspectorService) {}

  @Public()
  @Get('inspect')
  async inspect(@Query('url') url: unknown, @Query('dns') dns: unknown): Promise<unknown> {
    if (typeof url !== 'string' || url.length === 0) {
      return { error: 'missing "url" query parameter' };
    }
    const dnsMode = parseDnsMode(dns);
    try {
      return await this.inspector.inspect(url, dnsMode);
    } catch (err) {
      if (err instanceof ProxyBlockedError) {
        return { error: 'blocked', reason: err.reason, message: err.message };
      }
      return {
        error: 'inspection_failed',
        message: err instanceof Error ? err.message : 'unknown error',
      };
    }
  }
}
