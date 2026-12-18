import { Body, Controller, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { IsString, IsNotEmpty, IsUrl } from 'class-validator';
import { StripeService } from './stripe.service';

class CreateCheckoutDto {
  @IsString() @IsNotEmpty() @IsUrl({ require_tld: false }) successUrl!: string;
  @IsString() @IsNotEmpty() @IsUrl({ require_tld: false }) cancelUrl!: string;
}

@Controller('billing')
export class BillingController {
  constructor(private readonly stripe: StripeService) {}

  @Post('checkout')
  async createCheckout(@Body() dto: CreateCheckoutDto, @CurrentUser() user: SupabaseUser) {
    const session = await this.stripe.createSubscriptionCheckoutSession(
      user.id,
      dto.successUrl,
      dto.cancelUrl,
    );
    // The browser is redirected to this URL by the frontend — we never
    // render a card form ourselves, so no card data ever reaches our server.
    return { checkoutUrl: session.url };
  }
}
