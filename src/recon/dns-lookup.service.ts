import { Injectable } from '@nestjs/common';
import { promises as dns } from 'node:dns';

// Uses Node's BUILT-IN dns module — no dependency needed, and it's the
// standard, well-understood way to do this in Node. Chosen deliberately
// over a bundled "domain intelligence" npm package (several of which exist
// and were found during research) so this logic stays transparent and
// auditable, same philosophy as Module 3's hand-written static analysis.

export interface DnsRecords {
  a: string[];
  aaaa: string[];
  mx: { exchange: string; priority: number }[];
  ns: string[];
  txt: string[][];
  errors: Partial<Record<'a' | 'aaaa' | 'mx' | 'ns' | 'txt', string>>;
}

@Injectable()
export class DnsLookupService {
  async lookup(domain: string): Promise<DnsRecords> {
    const errors: DnsRecords['errors'] = {};

    const [a, aaaa, mx, ns, txt] = await Promise.all([
      dns.resolve4(domain).catch((e) => { errors.a = e.code ?? 'lookup failed'; return []; }),
      dns.resolve6(domain).catch((e) => { errors.aaaa = e.code ?? 'lookup failed'; return []; }),
      dns.resolveMx(domain).catch((e) => { errors.mx = e.code ?? 'lookup failed'; return []; }),
      dns.resolveNs(domain).catch((e) => { errors.ns = e.code ?? 'lookup failed'; return []; }),
      dns.resolveTxt(domain).catch((e) => { errors.txt = e.code ?? 'lookup failed'; return []; }),
    ]);

    return { a, aaaa, mx, ns, txt, errors };
  }
}
