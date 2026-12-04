export interface WifiNetworkObservation {
  ssid: string;
  bssid: string | null; // MAC address of the access point — null when the OS doesn't expose it
  signalPercent: number | null; // 0-100, normalized across platforms' differing units (dBm vs %)
  channel: number | null;
  band: string | null;
  radioType: string | null;
  authentication: string | null;
  cipher: string | null;
  rxMbps: number | null;
  txMbps: number | null;
  interfaceName: string | null;
  localIp: string | null;
  ipv6: string | null;
  subnetMask: string | null;
  dnsServers: string[];
  security: 'open' | 'wep' | 'wpa' | 'wpa2' | 'wpa3' | 'unknown';
  isCurrentConnection: boolean;
}

export type WifiFindingSeverity = 'info' | 'suspicious' | 'dangerous';

export interface WifiFinding {
  severity: WifiFindingSeverity;
  label: string;
  detail: string;
}

export interface WifiScanResult {
  networks: WifiNetworkObservation[];
  findings: WifiFinding[];
}
