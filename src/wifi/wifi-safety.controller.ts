import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { WifiSafetyService } from './wifi-safety.service';

@Controller('wifi/safety')
export class WifiSafetyController {
  constructor(private readonly service: WifiSafetyService) {}

  @Get('check')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 10 })) // scanning is relatively cheap but shelling out to OS commands repeatedly shouldn't be unbounded
  async check(@CurrentUser() user: SupabaseUser) {
    return this.service.check(user.id);
  }
}
