import { Injectable } from '@nestjs/common';
import { assertSafeTarget } from './ssrf-guard';
import { getDohDispatcher } from './doh-resolver';
import { stripTrackingParams } from './tracking-params';
import { isTrackerOrAd } from './adblock-engine';
import { rewriteHtml, rewriteCss } from './url-rewriter';
import type { ProxyFetchResult, ProxyRequestOptions } from './browser.types';

const FETCH_TIMEOUT_MS = 15000;
const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

interface CookieJarEntry {
  domain: string;
  cookie: string;
}

@Injectable()
export class BrowserProxyService {
  private readonly cookieJars = new Map<string, CookieJarEntry[]>();

  async fetchResource(
    opts: ProxyRequestOptions,
    proxyOrigin: string,
  ): Promise<ProxyFetchResult> {
    const cleanedUrl = stripTrackingParams(opts.targetUrl);
    const target = await assertSafeTarget(cleanedUrl, opts.dnsMode);

    const isSubResource = opts.resourceType !== 'document' && opts.resourceType !== 'stylesheet';
    if (opts.blockTrackers && isSubResource) {
      const blocked = await isTrackerOrAd(
        target.toString(),
        opts.documentUrl,
        opts.resourceType,
      );
      if (blocked) {
        return {
          status: 204,
          contentType: 'text/plain',
          body: Buffer.alloc(0),
          trackersBlocked: 1,
          cookiesStripped: !opts.allowCookies,
          finalUrl: target.toString(),
        };
      }
    }

    const headers: Record<string, string> = {
      'User-Agent': DESKTOP_USER_AGENT,
      'Accept-Language': 'en-US,en;q=0.9',
      DNT: '1',
    };

    if (opts.method === 'POST') {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }

    if (opts.allowCookies) {
      const cookieHeader = this.readCookies(opts.sessionId, target.hostname);
      if (cookieHeader) headers.Cookie = cookieHeader;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    const dispatcher = getDohDispatcher(opts.dnsMode);

    let response: Response;
    let arrayBuffer: ArrayBuffer;
    try {
      response = await fetch(target.toString(), {
        method: opts.method,
        ...(opts.method === 'POST' ? { body: opts.body ?? '' } : {}),
        headers,
        redirect: 'follow',
        signal: controller.signal,
        ...(dispatcher ? { dispatcher } : {}),
      } as RequestInit);
      arrayBuffer = await response.arrayBuffer();
    } finally {
      clearTimeout(timeout);
    }

    if (opts.allowCookies) {
      const setCookie =
        typeof response.headers.getSetCookie === 'function'
          ? response.headers.getSetCookie()
          : [];
      this.storeCookies(opts.sessionId, target.hostname, setCookie);
    }

    const contentType = response.headers.get('content-type') ?? 'application/octet-stream';
    const finalUrl = response.url || target.toString();
    let body = Buffer.from(arrayBuffer);

    if (contentType.includes('text/html')) {
      const html = body.toString('utf-8');
      body = Buffer.from(
        rewriteHtml(html, finalUrl, proxyOrigin, opts.dnsMode, {
          allowCookies: opts.allowCookies,
          blockTrackers: opts.blockTrackers,
          sessionId: opts.sessionId,
        }),
        'utf-8',
      );
    } else if (contentType.includes('text/css')) {
      const css = body.toString('utf-8');
      body = Buffer.from(
        rewriteCss(css, finalUrl, proxyOrigin, opts.dnsMode, {
          allowCookies: opts.allowCookies,
          blockTrackers: opts.blockTrackers,
          sessionId: opts.sessionId,
        }),
        'utf-8',
      );
    }

    return {
      status: response.status,
      contentType,
      body,
      trackersBlocked: 0,
      cookiesStripped: !opts.allowCookies,
      finalUrl,
    };
  }

  private readCookies(sessionId: string, domain: string): string | undefined {
    const entries = this.cookieJars.get(sessionId);
    if (!entries) return undefined;
    const matching = entries.filter((entry) => domain.endsWith(entry.domain));
    if (matching.length === 0) return undefined;
    return matching.map((entry) => entry.cookie).join('; ');
  }

  private storeCookies(sessionId: string, domain: string, setCookieHeaders: string[]): void {
    if (setCookieHeaders.length === 0) return;
    const existing = this.cookieJars.get(sessionId) ?? [];
    for (const raw of setCookieHeaders) {
      const [pair] = raw.split(';');
      if (pair) existing.push({ domain, cookie: pair.trim() });
    }
    this.cookieJars.set(sessionId, existing);
  }
}
