import * as cheerio from 'cheerio';
import type { DnsMode, ProxyResourceType } from './browser.types';

const PROXY_PATH = '/api/browser/proxy';

export interface ProxyPrivacyOptions {
  allowCookies: boolean;
  blockTrackers: boolean;
  sessionId: string;
}

function toProxyUrl(
  absoluteUrl: string,
  resourceType: ProxyResourceType,
  proxyOrigin: string,
  documentUrl: string,
  dnsMode: DnsMode,
  privacy: ProxyPrivacyOptions,
): string {
  const params = new URLSearchParams({
    url: absoluteUrl,
    rtype: resourceType,
    doc: documentUrl,
    cookies: String(privacy.allowCookies),
    block: String(privacy.blockTrackers),
    sid: privacy.sessionId,
  });
  if (dnsMode !== 'off') {
    params.set('dns', dnsMode);
  }
  return `${proxyOrigin}${PROXY_PATH}?${params.toString()}`;
}

function resolveUrl(maybeRelative: string, baseUrl: string): string | null {
  try {
    return new URL(maybeRelative, baseUrl).toString();
  } catch {
    return null;
  }
}

function rewriteUrlValue(
  value: string | undefined,
  baseUrl: string,
  proxyOrigin: string,
  resourceType: ProxyResourceType,
  dnsMode: DnsMode,
  privacy: ProxyPrivacyOptions,
): string | undefined {
  if (!value) return value;
  if (
    value.startsWith('data:') ||
    value.startsWith('javascript:') ||
    value.startsWith('#') ||
    value.startsWith('mailto:')
  ) {
    return value;
  }
  const absolute = resolveUrl(value, baseUrl);
  if (!absolute) return value;
  return toProxyUrl(absolute, resourceType, proxyOrigin, baseUrl, dnsMode, privacy);
}

const CSS_URL_PATTERN = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;

export function rewriteCss(
  css: string,
  baseUrl: string,
  proxyOrigin: string,
  dnsMode: DnsMode = 'off',
  privacy: ProxyPrivacyOptions = { allowCookies: false, blockTrackers: true, sessionId: 'anonymous' },
): string {
  return css.replace(CSS_URL_PATTERN, (full: string, quote: string, rawUrl: string) => {
    if (rawUrl.startsWith('data:')) return full;
    const absolute = resolveUrl(rawUrl, baseUrl);
    if (!absolute) return full;
    const proxied = toProxyUrl(absolute, 'image', proxyOrigin, baseUrl, dnsMode, privacy);
    return `url(${quote}${proxied}${quote})`;
  });
}

export function rewriteHtml(
  html: string,
  baseUrl: string,
  proxyOrigin: string,
  dnsMode: DnsMode = 'off',
  privacy: ProxyPrivacyOptions = { allowCookies: false, blockTrackers: true, sessionId: 'anonymous' },
): string {
  const $ = cheerio.load(html);

  $('meta[http-equiv="Content-Security-Policy" i]').remove();

  $('a[href], area[href]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('href'), baseUrl, proxyOrigin, 'document', dnsMode, privacy);
    if (next) $(el).attr('href', next);
  });

  $('form[action]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('action'), baseUrl, proxyOrigin, 'document', dnsMode, privacy);
    if (next) $(el).attr('action', next);
  });

  $('link[rel="stylesheet"][href]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('href'), baseUrl, proxyOrigin, 'stylesheet', dnsMode, privacy);
    if (next) $(el).attr('href', next);
  });

  $('script[src]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('src'), baseUrl, proxyOrigin, 'script', dnsMode, privacy);
    if (next) $(el).attr('src', next);
  });

  $('img[src]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('src'), baseUrl, proxyOrigin, 'image', dnsMode, privacy);
    if (next) $(el).attr('src', next);
  });

  $('iframe[src]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('src'), baseUrl, proxyOrigin, 'document', dnsMode, privacy);
    if (next) $(el).attr('src', next);
  });

  $('source[src]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('src'), baseUrl, proxyOrigin, 'media', dnsMode, privacy);
    if (next) $(el).attr('src', next);
  });

  $('video[src], audio[src]').each((_i, el) => {
    const next = rewriteUrlValue($(el).attr('src'), baseUrl, proxyOrigin, 'media', dnsMode, privacy);
    if (next) $(el).attr('src', next);
  });

  $('[style*="url("]').each((_i, el) => {
    const style = $(el).attr('style');
    if (style) $(el).attr('style', rewriteCss(style, baseUrl, proxyOrigin, dnsMode, privacy));
  });

  $('style').each((_i, el) => {
    const css = $(el).html();
    if (css) $(el).html(rewriteCss(css, baseUrl, proxyOrigin, dnsMode, privacy));
  });

  $('head').prepend('<meta name="referrer" content="no-referrer">');

  return $.html();
}
