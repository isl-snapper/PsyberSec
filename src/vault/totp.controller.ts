import { Body, Controller, Post, Get, Param, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { TotpService } from './totp.service';
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

class GenerateTotpDto {
  @IsString() @IsNotEmpty() @MaxLength(100) accountLabel!: string;
}

class StoreTotpDto {
  @IsString() @IsNotEmpty() masterPassword!: string;
  @IsString() @IsNotEmpty() @MaxLength(100) accountLabel!: string;
  @IsString() @IsNotEmpty() secret!: string;
}

class GetCodeDto {
  @IsString() @IsNotEmpty() masterPassword!: string;
}

@Controller('vault/totp')
export class TotpController {
  constructor(private readonly totp: TotpService) {}

  @Get('entries')
  async listEntries(@CurrentUser() user: SupabaseUser) {
    return this.totp.listEntries(user.id);
  }

  /** Generates a NEW secret, for when the user is adding 2FA for some OTHER account and wants PsyberSec to generate the secret itself (less common — usually the other service provides the secret/QR code instead, see storeSecret). */
  @Post('generate')
  generate(@Body() dto: GenerateTotpDto) {
    return this.totp.generateNewSecret(dto.accountLabel);
  }

  @Post('entries')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 20 }))
  async store(@Body() dto: StoreTotpDto, @CurrentUser() user: SupabaseUser) {
    return this.totp.storeSecret(user.id, dto.masterPassword, dto.accountLabel, dto.secret);
  }

  @Post('entries/:id/code')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 30 })) // codes are needed frequently, but still bounded
  async getCode(
    @Param('id') id: string,
    @Body() dto: GetCodeDto,
    @CurrentUser() user: SupabaseUser,
  ) {
    return this.totp.getCurrentCode(user.id, dto.masterPassword, id);
  }
}
