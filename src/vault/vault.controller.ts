import { Body, Controller, Post, Get, Delete, Param, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { VaultService } from './vault.service';
import { SetupVaultDto, UnlockVaultDto, AddVaultEntryDto } from './vault.dto';

@Controller('vault')
export class VaultController {
  constructor(private readonly vault: VaultService) {}

  @Get('status')
  async status(@CurrentUser() user: SupabaseUser) {
    return { isSetUp: await this.vault.isSetUp(user.id) };
  }

  @Post('setup')
  async setup(@Body() dto: SetupVaultDto, @CurrentUser() user: SupabaseUser) {
    await this.vault.setUp(user.id, dto.masterPassword);
    return { setUp: true };
  }

  // Tight rate limit — this is the route an attacker would hammer to brute-
  // force the master password. Argon2id's own slowness is the primary
  // defense; this is defense-in-depth on top of it.
  @Post('unlock')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 10 }))
  async unlock(@Body() dto: UnlockVaultDto, @CurrentUser() user: SupabaseUser) {
    const entries = await this.vault.listEntries(user.id, dto.masterPassword);
    return { entries };
  }

  @Post('entries')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 20 }))
  async addEntry(@Body() dto: AddVaultEntryDto, @CurrentUser() user: SupabaseUser) {
    return this.vault.addEntry(user.id, dto.masterPassword, {
      label: dto.label,
      username: dto.username,
      password: dto.password,
      notes: dto.notes,
    });
  }

  @Delete('entries/:id')
  async deleteEntry(@Param('id') id: string, @CurrentUser() user: SupabaseUser) {
    await this.vault.deleteEntry(user.id, id);
    return { deleted: true };
  }
}
