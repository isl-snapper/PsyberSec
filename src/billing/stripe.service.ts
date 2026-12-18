import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import Stripe from 'stripe';

// Single Stripe client instance, shared by both the checkout-creation and
// webhook-handling controllers. Deliberately does NOT hardcode an
// `apiVersion` string: as of stripe-node v11+, the SDK itself pins its
// requests to the API version current at the time that SDK version was
// released (confirmed during research) — hardcoding a version string here
// would drift out of sync with what the installed package actually expects
// and could silently mismatch the webhook endpoint's configured version.
// Let the package manage this; only override apiVersion explicitly if a
// specific, deliberate reason arises later.

@Injectable()
export class StripeService {
  private stripeClient?: Stripe;

  private get client(): Stripe {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!secretKey) {
      throw new ServiceUnavailableException('Stripe billing is disabled.');
    }
    return (this.stripeClient ??= new Stripe(secretKey));
  }

  async createSubscriptionCheckoutSession(userId: string, successUrl: string, cancelUrl: string) {
    return this.client.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: process.env.STRIPE_PRICE_ID_PRO!, quantity: 1 }],
      client_reference_id: userId, // ties this checkout session to OUR user, read back in the webhook
      success_url: successUrl,
      cancel_url: cancelUrl,
    });
  }

  constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
    return this.client.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  }
}
