import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { JobOfferService } from './job-offer.service';
import { AssessRequestDto } from './detector.dto';

@Controller('detectors/job-offer')
export class JobOfferController {
  constructor(private readonly service: JobOfferService) {}

  @Post('check')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 20 }))
  async check(@Body() dto: AssessRequestDto, @CurrentUser() user: SupabaseUser) {
    return this.service.check(user.id, dto.content, dto.provider, dto.modelId);
  }
}
