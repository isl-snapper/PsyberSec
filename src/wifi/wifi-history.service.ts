import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, desc } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { wifiObservations } from '../database/schema';
import type { WifiNetworkObservation, WifiFinding } from './wifi.types';

// Keeps a LOCAL history of networks seen, scoped per-user, so the downgrade
// check ("this SSID used to be WPA2, now it's open") has something to
// compare against. This is genuinely useful security-relevant history, not
// raw sensitive content — storing "saw network X with security Y on date Z"
// is categorically different from storing scanned message/file content, so
// it's fine in scan_history-adjacent style storage per the project's
// local-first principle (which concerns scanned CONTENT, not network
// metadata like this).

@Injectable()
export class WifiHistoryService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async recordObservation(userId: string, networks: WifiNetworkObservation[]): Promise<void> {
    const current = networks.find((n) => n.isCurrentConnection);
    if (!current) return; // only worth tracking history for the user's actual connection, not every passerby network

    await this.db.insert(wifiObservations).values({
      userId,
      ssid: current.ssid,
      bssid: current.bssid,
      security: current.security,
    });
  }

  async checkForDowngrade(
    userId: string,
    current: WifiNetworkObservation,
  ): Promise<WifiFinding | null> {
    const previous = await this.db
      .select()
      .from(wifiObservations)
      .where(eq(wifiObservations.userId, userId))
      .orderBy(desc(wifiObservations.observedAt))
      .limit(10);

    const priorSighting = previous.find(
      (p) => p.ssid === current.ssid && p.security !== current.security,
    );
    if (!priorSighting) return null;

    const securityRank: Record<string, number> = {
      open: 0,
      wep: 1,
      unknown: 1,
      wpa: 2,
      wpa2: 3,
      wpa3: 4,
    };
    const wasStronger = (securityRank[priorSighting.security] ?? 0) > (securityRank[current.security] ?? 0);
    if (!wasStronger) return null;

    return {
      severity: 'suspicious',
      label: `Security downgrade on "${current.ssid}"`,
      detail: `This network was previously seen using ${priorSighting.security.toUpperCase()} encryption, but is now using ${current.security.toUpperCase()}. This could mean the router's settings changed — or that this is a different access point impersonating a network you trust.`,
    };
  }
}
