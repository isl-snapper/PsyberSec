import { Module } from '@nestjs/common';
import { WifiSafetyService } from './wifi-safety.service';
import { WifiSafetyController } from './wifi-safety.controller';
import { WifiHistoryService } from './wifi-history.service';
import { SpeedTestService } from './speed-test.service';
import { SpeedTestController } from './speed-test.controller';

// IMPORTANT ARCHITECTURAL NOTE — read before touching this module.
//
// Research for this module (confirmed directly, not assumed) found that
// listing NEARBY Wi-Fi networks without elevated privileges is NOT possible
// on macOS or Linux as of current OS versions:
//   - macOS: the old `airport` CLI tool is fully removed since Sonoma 14.4.
//     Its replacement, `wdutil`, requires sudo. A full passive scan (not
//     just the current connection) additionally requires Location Services
//     permission, which isn't grantable to a plain CLI/npm package — only
//     to a signed app bundle.
//   - Linux: `iwlist scan` (what most "no-dependency" wifi npm packages
//     shell out to) only returns the FULL list of nearby networks when run
//     with sudo. Without it, you get only the currently-connected network.
//   - Windows: `netsh wlan show networks mode=bssid` genuinely works
//     WITHOUT admin privileges — this is the one platform where a full
//     passive scan is achievable as originally scoped.
//
// Given that, this module has TWO distinct capability tiers, and is honest
// with the user about which one is active on their machine rather than
// silently failing or faking data:
//   1. CURRENT-CONNECTION mode (works on every OS, no privileges needed):
//      reports the encryption/signal of whatever network you're already
//      connected to. See wifi-safety.service.ts's getCurrentConnection().
//   2. FULL-SCAN mode (works unprompted on Windows; requires the process to
//      be run elevated on macOS/Linux): lists every nearby network, which
//      is what evil-twin/duplicate-SSID detection actually needs. See
//      getFullScan() — it attempts the scan and returns a clear
//      "unavailable, here's why" result rather than an empty list that
//      looks like "no networks found."
//
// This two-tier design was a deliberate scope reduction from the original
// plan (see GUARD_PROJECT_SPEC.md's Wi-Fi feature notes) — it keeps the
// "no-admin" promise honest rather than silently breaking on two of three
// major OSes.

@Module({
  controllers: process.env.RAILWAY_PROJECT_ID || process.env.PSYBER_HOSTED === 'true'
    ? []
    : [WifiSafetyController, SpeedTestController],
  providers: [WifiSafetyService, WifiHistoryService, SpeedTestService],
})
export class WifiModule {}
