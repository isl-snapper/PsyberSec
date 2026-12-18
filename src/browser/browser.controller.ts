import { All, Body, Controller, Query, Req, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import type { Request, Response } from 'express';
import { BrowserProxyService } from './browser.service';
import { ProxyBlockedError, parseDnsMode } from './browser.types';
import type { ProxyResourceType } from './browser.types';

const VALID_RESOURCE_TYPES: ReadonlySet<string> = new Set([
  'document',
  'stylesheet',
  'script',
  'image',
  'font',
  'xhr',
  'media',
  'other',
]);

function parseResourceType(value: unknown): ProxyResourceType {
  if (typeof value === 'string' && VALID_RESOURCE_TYPES.has(value)) {
    return value as ProxyResourceType;
  }
  return 'other';
}

function getProxyOrigin(req: Request): string {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const protocol =
    typeof forwardedProto === 'string' ? (forwardedProto.split(',')[0] ?? req.protocol) : req.protocol;
  return `${protocol}://${req.get('host') ?? 'localhost'}`;
}

function getFrameAncestorsPolicy(): string {
  const configuredWebOrigin = process.env.WEB_ORIGIN;
  if (!configuredWebOrigin) return "frame-ancestors 'self'";

  try {
    return `frame-ancestors 'self' ${new URL(configuredWebOrigin).origin}`;
  } catch {
    return "frame-ancestors 'self'";
  }
}

@Controller('api/browser')
export class BrowserController {
  constructor(private readonly browserService: BrowserProxyService) {}

  @Public()
  @All('proxy')
  async proxy(
    @Query('url') url: unknown,
    @Query('rtype') rtype: unknown,
    @Query('doc') doc: unknown,
    @Query('cookies') cookies: unknown,
    @Query('block') block: unknown,
    @Query('dns') dns: unknown,
    @Query('sid') sid: unknown,
    @Body() body: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    if (typeof url !== 'string' || url.length === 0) {
      res.status(400).json({ error: 'missing "url" query parameter' });
      return;
    }

    const resourceType = parseResourceType(rtype);
    const documentUrl = typeof doc === 'string' && doc.length > 0 ? doc : url;
    const allowCookies = cookies === 'true';
    const blockTrackers = block !== 'false';
    const dnsMode = parseDnsMode(dns);
    const sessionId = typeof sid === 'string' && sid.length > 0 ? sid : 'anonymous';
    const proxyOrigin = getProxyOrigin(req);
    const method = req.method === 'POST' ? 'POST' : 'GET';
    const formBody = method === 'POST' ? serializeFormBody(body) : undefined;

    try {
      const result = await this.browserService.fetchResource(
        { targetUrl: url, method, body: formBody, resourceType, documentUrl, allowCookies, blockTrackers, dnsMode, sessionId },
        proxyOrigin,
      );

      res.status(result.status);
      res.set('Content-Type', result.contentType);
      res.set('X-Trackers-Blocked', String(result.trackersBlocked));
      res.set('X-Cookies-Stripped', String(result.cookiesStripped));
      res.removeHeader('X-Frame-Options');
      res.set('Content-Security-Policy', getFrameAncestorsPolicy());
      res.send(result.body);
    } catch (err) {
      if (err instanceof ProxyBlockedError) {
        res.status(403).json({ error: 'blocked', reason: err.reason, message: err.message });
        return;
      }
      res.status(502).json({
        error: 'upstream_fetch_failed',
        message: err instanceof Error ? err.message : 'unknown error',
      });
    }
  }
}

function serializeFormBody(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(body)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
          params.append(key, String(item));
        }
      }
    } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      params.append(key, String(value));
    }
  }
  return params.toString();
}
