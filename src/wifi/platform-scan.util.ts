import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { networkInterfaces, platform } from 'node:os';
import { getServers } from 'node:dns';
import type { WifiNetworkObservation } from './wifi.types';

const execAsync = promisify(exec);

// Read only the Wi-Fi connection visible to the machine running this server.

interface LocalNetworkInfo {
  interfaceName: string | null;
  localIp: string | null;
  ipv6: string | null;
  subnetMask: string | null;
  dnsServers: string[];
}

function getLocalNetworkInfo(preferredName?: string | null): LocalNetworkInfo {
  const ifaces = networkInterfaces();
  const entries = Object.entries(ifaces);

  const matchEntry =
    (preferredName ? entries.find(([name]) => name.toLowerCase() === preferredName.toLowerCase()) : undefined) ??
    entries.find(([name, addrs]) => /wi-?fi|wlan|en0|wlp/i.test(name) && addrs?.some((a) => !a.internal)) ??
    entries.find(([, addrs]) => addrs?.some((a) => !a.internal && a.family === 'IPv4'));

  const addrs = matchEntry?.[1] ?? [];
  const ipv4 = addrs.find((a) => a.family === 'IPv4' && !a.internal);
  const ipv6 = addrs.find((a) => a.family === 'IPv6' && !a.internal);

  let dnsServers: string[] = [];
  try {
    dnsServers = getServers();
  } catch {
    dnsServers = [];
  }

  return {
    interfaceName: matchEntry?.[0] ?? preferredName ?? null,
    localIp: ipv4?.address ?? null,
    ipv6: ipv6?.address ?? null,
    subnetMask: ipv4?.netmask ?? null,
    dnsServers,
  };
}

export async function getCurrentConnection(): Promise<WifiNetworkObservation | null> {
  const os = platform();
  if (os === 'win32') return getCurrentWindows();
  if (os === 'darwin') return getCurrentMacOS();
  if (os === 'linux') return getCurrentLinux();
  return null;
}

function mapWindowsAuthToSecurity(auth?: string): WifiNetworkObservation['security'] {
  if (!auth) return 'unknown';
  const a = auth.toLowerCase();
  if (a.includes('open')) return 'open';
  if (a.includes('wep')) return 'wep';
  if (a.includes('wpa3')) return 'wpa3';
  if (a.includes('wpa2')) return 'wpa2';
  if (a.includes('wpa')) return 'wpa';
  return 'unknown';
}

function parseOptionalNumber(raw?: string): number | null {
  if (!raw) return null;
  const num = Number.parseFloat(raw.trim());
  return Number.isFinite(num) ? num : null;
}

async function getCurrentWindows(): Promise<WifiNetworkObservation | null> {
  let stdout: string;
  try {
    ({ stdout } = await execAsync('netsh wlan show interfaces'));
  } catch {
    return null;
  }
  const ssidMatch = stdout.match(/^\s*SSID\s*:\s*(.+)$/m);
  if (!ssidMatch) return null;

  const nameMatch = stdout.match(/^\s*Name\s*:\s*(.+)$/m);
  const bssidMatch = stdout.match(/^\s*(?:AP\s+)?BSSID\s*:\s*([0-9a-fA-F:]+)/m);
  const bandMatch = stdout.match(/^\s*Band\s*:\s*(.+)$/m);
  const channelMatch = stdout.match(/^\s*Channel\s*:\s*(\d+)/m);
  const radioMatch = stdout.match(/^\s*Radio type\s*:\s*(.+)$/m);
  const authMatch = stdout.match(/^\s*Authentication\s*:\s*(.+)$/m);
  const cipherMatch = stdout.match(/^\s*Cipher\s*:\s*(.+)$/m);
  const rxMatch = stdout.match(/^\s*Receive rate \(Mbps\)\s*:\s*([0-9.]+)/m);
  const txMatch = stdout.match(/^\s*Transmit rate \(Mbps\)\s*:\s*([0-9.]+)/m);
  const signalMatch = stdout.match(/^\s*Signal\s*:\s*(\d+)%/m);

  const authentication = authMatch?.[1]?.trim() ?? null;
  const netInfo = getLocalNetworkInfo(nameMatch?.[1]?.trim());

  return {
    ssid: ssidMatch[1].trim(),
    bssid: bssidMatch?.[1]?.toLowerCase() ?? null,
    signalPercent: signalMatch ? parseInt(signalMatch[1], 10) : null,
    channel: channelMatch ? parseInt(channelMatch[1], 10) : null,
    band: bandMatch?.[1]?.trim() ?? null,
    radioType: radioMatch?.[1]?.trim() ?? null,
    authentication,
    cipher: cipherMatch?.[1]?.trim() ?? null,
    rxMbps: parseOptionalNumber(rxMatch?.[1]),
    txMbps: parseOptionalNumber(txMatch?.[1]),
    ...netInfo,
    security: mapWindowsAuthToSecurity(authentication ?? undefined),
    isCurrentConnection: true,
  };
}

async function getCurrentMacOS(): Promise<WifiNetworkObservation | null> {
  let ssidOutput: string;
  try {
    ({ stdout: ssidOutput } = await execAsync(
      "networksetup -getairportnetwork en0 2>/dev/null || true",
    ));
  } catch {
    return null;
  }
  const ssidMatch = ssidOutput.match(/Current Wi-Fi Network:\s*(.+)/);
  if (!ssidMatch) return null;

  const netInfo = getLocalNetworkInfo('en0');

  return {
    ssid: ssidMatch[1].trim(),
    bssid: null, // not obtainable without sudo on current macOS
    signalPercent: null,
    channel: null,
    band: null,
    radioType: null,
    authentication: null,
    cipher: null,
    rxMbps: null,
    txMbps: null,
    ...netInfo,
    security: 'unknown', // networksetup doesn't expose this without further privileged tooling
    isCurrentConnection: true,
  };
}

async function getCurrentLinux(): Promise<WifiNetworkObservation | null> {
  let ssid: string | null = null;
  let signalPercent: number | null = null;

  // Prefer NetworkManager when available; many current Linux systems no
  // longer install the legacy wireless-tools package that provides iwconfig.
  try {
    const { stdout } = await execAsync('nmcli -t -f IN-USE,SSID dev wifi');
    const active = stdout.split(/\r?\n/).find((line) => line.startsWith('*:'));
    if (active) ssid = active.slice(2).replace(/\\:/g, ':').trim();
  } catch {
    // Fall through to the wireless-tools commands when NetworkManager is absent.
  }

  if (!ssid) {
    try {
      const { stdout } = await execAsync('iwgetid -r');
      ssid = stdout.trim() || null;
    } catch {
      // Fall through to iwconfig for older systems.
    }
  }

  if (!ssid) {
    try {
      const { stdout } = await execAsync('iwconfig 2>/dev/null || true');
      const essidMatch = stdout.match(/ESSID:"([^\"]*)"/);
      ssid = essidMatch?.[1] || null;
      const qualityMatch = stdout.match(/Link Quality=(\d+)\/(\d+)/);
      signalPercent = qualityMatch
        ? Math.round((parseInt(qualityMatch[1], 10) / parseInt(qualityMatch[2], 10)) * 100)
        : null;
    } catch {
      return null;
    }
  }
  if (!ssid) return null;

  const netInfo = getLocalNetworkInfo();

  return {
    ssid,
    bssid: null,
    signalPercent,
    channel: null,
    band: null,
    radioType: null,
    authentication: null,
    cipher: null,
    rxMbps: null,
    txMbps: null,
    ...netInfo,
    security: 'unknown', // iwconfig alone doesn't reliably expose encryption type across distros
    isCurrentConnection: true,
  };
}
