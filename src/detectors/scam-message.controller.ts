import { Body, Controller, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { UseGuards } from '@nestjs/common';
import { ScamMessageService } from './scam-message.service';
import { AssessRequestDto } from './detector.dto';

@Controller('detectors/scam-message')
export class ScamMessageController {
  constructor(private readonly service: ScamMessageService) {}

  @Post('check')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 20 })) // generous but bounded — protects the user's own LLM quota from accidental spam
  async check(@Body() dto: AssessRequestDto, @CurrentUser() user: SupabaseUser) {
    return this.service.check(user.id, dto.content, dto.provider, dto.modelId);
  }
}
