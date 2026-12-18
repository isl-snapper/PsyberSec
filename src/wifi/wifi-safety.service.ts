import { Injectable } from '@nestjs/common';
import { getCurrentConnection } from './platform-scan.util';
import { WifiHistoryService } from './wifi-history.service';
import type { WifiScanResult, WifiNetworkObservation, WifiFinding } from './wifi.types';

@Injectable()
export class WifiSafetyService {
  constructor(private readonly history: WifiHistoryService) {}

  async check(userId: string): Promise<WifiScanResult> {
    const current = await getCurrentConnection();
    const networks = current ? [current] : [];
    const findings = this.evaluateNetworks(networks);

    await this.history.recordObservation(userId, networks);

    // Check for a security downgrade compared to the last time we saw this
    // SSID — only meaningful if we have history AND this is the user's own
    // current network (downgrade history for networks the user merely
    // walked past is far less actionable/relevant).
    if (current) {
      const downgrade = await this.history.checkForDowngrade(userId, current);
      if (downgrade) findings.push(downgrade);
    }

    return { networks, findings };
  }

  private evaluateNetworks(networks: WifiNetworkObservation[]): WifiFinding[] {
    const findings: WifiFinding[] = [];

    for (const net of networks) {
      if (net.security === 'open') {
        findings.push({
          severity: 'dangerous',
          label: `Unsecured network: ${net.ssid}`,
          detail:
            'This network has no password protection. Anyone nearby can see your unencrypted traffic. Avoid logging into sensitive accounts while connected to it.',
        });
      } else if (net.security === 'wep') {
        findings.push({
          severity: 'dangerous',
          label: `Weak encryption: ${net.ssid}`,
          detail:
            'WEP encryption is outdated and can be broken in minutes with freely available tools. Treat this network as effectively unprotected.',
        });
      } else if (net.security === 'wpa') {
        findings.push({
          severity: 'suspicious',
          label: `Legacy WPA encryption on ${net.ssid}`,
          detail:
            'WPA (version 1) relies on older TKIP cryptography with known weaknesses. Prefer WPA2 or WPA3 whenever possible.',
        });
      } else if (net.security === 'wpa2' || net.security === 'wpa3') {
        const authLabel = net.authentication ?? net.security.toUpperCase();
        const cipherNote = net.cipher ? ` using ${net.cipher} cipher` : '';
        findings.push({
          severity: 'info',
          label: `Strong encryption verified (${authLabel})`,
          detail: `${net.ssid} is protected with ${authLabel}${cipherNote}, which provides modern over-the-air traffic encryption.`,
        });
      } else {
        findings.push({
          severity: 'info',
          label: `Encryption type unavailable for ${net.ssid}`,
          detail:
            'The operating system did not expose the Wi-Fi authentication mode to this scan. Verify in your OS network settings that WPA2 or WPA3 is active.',
        });
      }

      if (net.cipher && net.cipher.toUpperCase().includes('TKIP')) {
        findings.push({
          severity: 'suspicious',
          label: `Deprecated TKIP cipher detected on ${net.ssid}`,
          detail:
            'TKIP is a legacy cipher with known cryptographic weaknesses. Switch the router to AES/CCMP if you control this network.',
        });
      }

      if (net.signalPercent !== null && net.signalPercent < 35) {
        findings.push({
          severity: 'suspicious',
          label: `Weak Wi-Fi signal (${net.signalPercent}%)`,
          detail:
            'Low signal strength increases packet loss and may cause your device to roam to an untrusted or weaker access point.',
        });
      }

      if (net.localIp) {
        const maskNote = net.subnetMask ? ` (subnet ${net.subnetMask})` : '';
        const ifaceNote = net.interfaceName ? ` on ${net.interfaceName}` : '';
        findings.push({
          severity: 'info',
          label: `Local IP assigned: ${net.localIp}`,
          detail: `Active IPv4 address ${net.localIp}${maskNote}${ifaceNote}.${net.ipv6 ? ` IPv6: ${net.ipv6}.` : ''}`,
        });
      }

      if (net.dnsServers.length > 0) {
        findings.push({
          severity: 'info',
          label: `DNS servers: ${net.dnsServers.join(', ')}`,
          detail:
            'Domain lookups are currently routed through these DNS resolvers. If you are on a public network, consider encrypted DNS (DoH/DoT) or a trusted VPN.',
        });
      }
    }

    return findings;
  }
}
