import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { SpeedTestService } from './speed-test.service';
import { WifiSafetyService } from './wifi-safety.service';

@Controller('wifi/speed-test')
export class SpeedTestController {
  constructor(
    private readonly speedTest: SpeedTestService,
    private readonly wifiSafety: WifiSafetyService,
  ) {}

  @Get('run')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 5 })) // speed tests move real data — keep this tighter than other routes
  async run(@CurrentUser() user: SupabaseUser) {
    const [result, wifiState] = await Promise.all([
      this.speedTest.run(),
      this.wifiSafety.check(user.id),
    ]);

    // Correlate signal strength with throughput so the frontend can show a
    // single, coherent insight ("your signal is weak, that's likely why
    // speed is low") rather than two unrelated numbers — this was the
    // explicit reason this page was scoped as a section alongside Wi-Fi
    // safety rather than a fully standalone, uncorrelated feature.
    const currentNetwork = wifiState.networks.find((n) => n.isCurrentConnection);
    const correlationNote = this.buildCorrelationNote(result, currentNetwork?.signalPercent ?? null);

    return { ...result, signalPercent: currentNetwork?.signalPercent ?? null, correlationNote };
  }

  private buildCorrelationNote(
    result: { downloadMbps: number },
    signalPercent: number | null,
  ): string | null {
    if (signalPercent === null) return null;
    if (signalPercent < 40 && result.downloadMbps < 10) {
      return 'Your Wi-Fi signal is weak, which is a likely cause of the slow speed — try moving closer to your router.';
    }
    if (signalPercent >= 70 && result.downloadMbps < 10) {
      return 'Your signal is strong, so the slow speed is more likely an ISP or network congestion issue than a Wi-Fi range problem.';
    }
    return null;
  }
}
