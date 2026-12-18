import { Module } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { BillingController } from './billing.controller';
import { StripeWebhookController } from './stripe-webhook.controller';

// Stripe is used here strictly in TEST MODE for learning purposes (see
// GUARD_PROJECT_SPEC.md — this is a practice feature, not a course
// requirement). The flow: a hosted Stripe Checkout session (NOT a
// custom-built card form — we never touch card details directly, which is
// both simpler and the PCI-compliant-by-default approach), tied to our own
// user via client_reference_id, confirmed asynchronously via a
// signature-verified webhook rather than trusting the browser's redirect
// alone (a user could close the tab or the redirect could be spoofed — the
// webhook is the actual source of truth for "did they pay").

@Module({
  controllers: [BillingController, StripeWebhookController],
  providers: [StripeService],
})
export class BillingModule {}
