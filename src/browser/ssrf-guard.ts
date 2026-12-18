import { isIP } from 'node:net';
import { ProxyBlockedError, type DnsMode } from './browser.types';
import { resolveHost } from './doh-resolver';

const BLOCKED_HOSTNAMES = new Set(['localhost', '0.0.0.0']);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) {
    return true; // malformed -> treat as unsafe rather than letting it through
  }
  const [a, b] = parts as [number, number, number, number];
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 0) return true;
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // unique local
  if (normalized.startsWith('fe80')) return true; // link-local
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIPv4(normalized.slice('::ffff:'.length));
  }
  return false;
}

function stripBrackets(hostname: string): string {
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

export async function assertSafeTarget(rawUrl: string, dnsMode: DnsMode = 'off'): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ProxyBlockedError('Malformed URL.', 'scheme');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ProxyBlockedError(`Scheme "${parsed.protocol}" is not allowed.`, 'scheme');
  }

  const hostname = stripBrackets(parsed.hostname.toLowerCase());
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new ProxyBlockedError('Target host is blocked.', 'ssrf');
  }

  const directIpVersion = isIP(hostname);
  if (directIpVersion === 4 && isPrivateIPv4(hostname)) {
    throw new ProxyBlockedError('Target IP is private or reserved.', 'ssrf');
  }
  if (directIpVersion === 6 && isPrivateIPv6(hostname)) {
    throw new ProxyBlockedError('Target IP is private or reserved.', 'ssrf');
  }

  if (directIpVersion === 0) {
    let records: Array<{ address: string; family: number }>;
    try {
      records = await resolveHost(hostname, dnsMode);
    } catch (err) {
      if (err instanceof ProxyBlockedError) throw err;
      throw new ProxyBlockedError('Could not resolve host.', 'ssrf');
    }

    for (const record of records) {
      const unsafe =
        record.family === 4 ? isPrivateIPv4(record.address) : isPrivateIPv6(record.address);
      if (unsafe) {
        throw new ProxyBlockedError(
          'Target host resolves to a private or reserved address.',
          'ssrf',
        );
      }
    }
  }

  return parsed;
}
