import { lookup } from 'node:dns/promises';
import type { LookupAddress, LookupOptions } from 'node:dns';
import { isIP } from 'node:net';
import { Agent, type Dispatcher } from 'undici';
import { ProxyBlockedError, type DnsMode } from './browser.types';

export interface DnsRecord {
  address: string;
  family: 4 | 6;
}

interface DohConfig {
  url: string;
  bootstrapIp: string;
  label: string;
}

const DOH_CONFIGS: Record<Exclude<DnsMode, 'off'>, DohConfig> = {
  standard: {
    url: 'https://cloudflare-dns.com/dns-query',
    bootstrapIp: '1.1.1.1',
    label: 'Cloudflare Standard (1.1.1.1)',
  },
  malware: {
    url: 'https://security.cloudflare-dns.com/dns-query',
    bootstrapIp: '1.1.1.2',
    label: 'Cloudflare Malware Blocking (1.1.1.2)',
  },
  family: {
    url: 'https://family.cloudflare-dns.com/dns-query',
    bootstrapIp: '1.1.1.3',
    label: 'Cloudflare Family Protection (1.1.1.3)',
  },
};

interface DnsJsonAnswer {
  type?: number;
  TTL?: number;
  data?: string;
}

interface DnsJsonResponse {
  Status?: number;
  Answer?: DnsJsonAnswer[];
}

interface CacheEntry {
  records: DnsRecord[];
  expiresAt: number;
}

const DNS_CACHE = new Map<string, CacheEntry>();
const BOOTSTRAP_AGENTS = new Map<Exclude<DnsMode, 'off'>, Agent>();
const DOH_DISPATCHERS = new Map<Exclude<DnsMode, 'off'>, Agent>();

function getBootstrapAgent(mode: Exclude<DnsMode, 'off'>): Agent {
  const existing = BOOTSTRAP_AGENTS.get(mode);
  if (existing) return existing;

  const bootstrapIp = DOH_CONFIGS[mode].bootstrapIp;
  const agent = new Agent({
    connect: {
      lookup: (_hostname, options, callback) => {
        if (options && typeof options === 'object' && 'all' in options && options.all) {
          callback(null, [{ address: bootstrapIp, family: 4 }]);
          return;
        }
        callback(null, bootstrapIp, 4);
      },
    },
  });
  BOOTSTRAP_AGENTS.set(mode, agent);
  return agent;
}

function isSinkholeIp(ip: string): boolean {
  return ip === '0.0.0.0' || ip === '::' || ip === '0:0:0:0:0:0:0:0';
}

async function queryDohRecordType(
  hostname: string,
  recordType: 'A' | 'AAAA',
  mode: Exclude<DnsMode, 'off'>,
): Promise<{ records: DnsRecord[]; minTtl: number; sinkholed: boolean }> {
  const config = DOH_CONFIGS[mode];
  const queryUrl = `${config.url}?name=${encodeURIComponent(hostname)}&type=${recordType}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(queryUrl, {
      headers: { Accept: 'application/dns-json' },
      dispatcher: getBootstrapAgent(mode),
      signal: controller.signal,
    } as RequestInit);

    if (!res.ok) {
      throw new Error(`DoH query failed with HTTP ${res.status}`);
    }

    const payload = (await res.json()) as DnsJsonResponse;
    const answers = Array.isArray(payload.Answer) ? payload.Answer : [];
    const expectedType = recordType === 'A' ? 1 : 28;
    const expectedFamily: 4 | 6 = recordType === 'A' ? 4 : 6;

    const records: DnsRecord[] = [];
    let minTtl = 60;
    let sinkholed = false;

    for (const answer of answers) {
      if (answer.type !== expectedType || typeof answer.data !== 'string') continue;
      if (isSinkholeIp(answer.data)) {
        sinkholed = true;
        continue;
      }
      if (isIP(answer.data) === expectedFamily) {
        records.push({ address: answer.data, family: expectedFamily });
        if (typeof answer.TTL === 'number' && answer.TTL > 0) {
          minTtl = Math.min(minTtl, answer.TTL);
        }
      }
    }

    return { records, minTtl, sinkholed };
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveHost(hostname: string, dnsMode: DnsMode): Promise<DnsRecord[]> {
  if (dnsMode === 'off') {
    const osRecords = await lookup(hostname, { all: true, verbatim: true });
    return osRecords.map((r) => ({
      address: r.address,
      family: r.family === 6 ? 6 : 4,
    }));
  }

  const cacheKey = `${dnsMode}:${hostname.toLowerCase()}`;
  const cached = DNS_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.records;
  }

  const [v4Result, v6Result] = await Promise.allSettled([
    queryDohRecordType(hostname, 'A', dnsMode),
    queryDohRecordType(hostname, 'AAAA', dnsMode),
  ]);

  const records: DnsRecord[] = [];
  let minTtl = 300;
  let sinkholed = false;

  if (v4Result.status === 'fulfilled') {
    records.push(...v4Result.value.records);
    minTtl = Math.min(minTtl, v4Result.value.minTtl);
    if (v4Result.value.sinkholed) sinkholed = true;
  }
  if (v6Result.status === 'fulfilled') {
    records.push(...v6Result.value.records);
    minTtl = Math.min(minTtl, v6Result.value.minTtl);
    if (v6Result.value.sinkholed) sinkholed = true;
  }

  if (records.length === 0) {
    if (sinkholed) {
      throw new ProxyBlockedError(
        `Domain blocked by ${DOH_CONFIGS[dnsMode].label}.`,
        'dns',
      );
    }
    throw new ProxyBlockedError('Could not resolve host via Cloudflare DoH.', 'ssrf');
  }

  const boundedTtlMs = Math.min(Math.max(minTtl, 30), 300) * 1000;
  DNS_CACHE.set(cacheKey, {
    records,
    expiresAt: Date.now() + boundedTtlMs,
  });

  return records;
}

export function createDohLookup(dnsMode: Exclude<DnsMode, 'off'>) {
  return (
    hostname: string,
    options: LookupOptions,
    callback: (
      err: NodeJS.ErrnoException | null,
      address: string | LookupAddress[],
      family?: number,
    ) => void,
  ): void => {
    resolveHost(hostname, dnsMode)
      .then((records) => {
        const lookupOptions = options ?? {};
        const matchingRecords =
          lookupOptions.family === 4 || lookupOptions.family === 6
            ? records.filter((record) => record.family === lookupOptions.family)
            : records;

        if (matchingRecords.length === 0) {
          const error = new Error(`No DNS records found for ${hostname}`) as NodeJS.ErrnoException;
          error.code = 'ENOTFOUND';
          callback(error, '');
          return;
        }

        if (lookupOptions.all) {
          callback(null, matchingRecords);
          return;
        }

        const first = matchingRecords[0];
        if (!first) {
          const error = new Error(`No DNS records found for ${hostname}`) as NodeJS.ErrnoException;
          error.code = 'ENOTFOUND';
          callback(error, '');
          return;
        }
        callback(null, first.address, first.family);
      })
      .catch((err: unknown) => {
        const error =
          err instanceof Error ? (err as NodeJS.ErrnoException) : new Error('DoH lookup failed') as NodeJS.ErrnoException;
        error.code ??= 'EAI_FAIL';
        callback(error, '');
      });
  };
}

export function getDohDispatcher(dnsMode: DnsMode): Dispatcher | undefined {
  if (dnsMode === 'off') return undefined;

  const existing = DOH_DISPATCHERS.get(dnsMode);
  if (existing) return existing;

  const agent = new Agent({
    connect: {
      lookup: createDohLookup(dnsMode),
    },
  });
  DOH_DISPATCHERS.set(dnsMode, agent);
  return agent;
}
