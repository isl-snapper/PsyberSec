import {
  Controller,
  Post,
  Req,
  Headers,
  BadRequestException,
  Logger,
  RawBodyRequest,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import type { Request } from 'express';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { subscriptions } from '../database/schema';
import { StripeService } from './stripe.service';

// Public (no Supabase auth) — Stripe itself calls this endpoint, not a
// logged-in browser. The SIGNATURE VERIFICATION in constructWebhookEvent()
// is what proves this request genuinely came from Stripe, not the Supabase
// auth guard. This is why main.ts (Module 1) creates the Nest app with
// `rawBody: true` — Stripe's signature check needs the EXACT raw bytes of
// the request body, not Nest's already-parsed JSON object, or verification
// fails even for a genuine Stripe request.
//
// Listens to a SPECIFIC, narrow set of events (confirmed during research as
// the recommended practice — subscribing to "all events" is discouraged
// and creates noise), rather than branching on every possible Stripe event
// type.

@Controller('billing/webhook')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(
    private readonly stripe: StripeService,
    @InjectDrizzle() private readonly db: NodePgDatabase,
  ) {}

  @Public()
  @Post()
  async handleWebhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature: string) {
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header.');
    }
    if (!req.rawBody) {
      // Would indicate main.ts's `rawBody: true` option (Module 1) was
      // removed or misconfigured — fail loudly rather than attempt
      // verification against a re-serialized (and therefore
      // signature-mismatching) body.
      throw new BadRequestException(
        'Raw request body unavailable — check that the Nest app was created with rawBody: true.',
      );
    }

    let event;
    try {
      event = this.stripe.constructWebhookEvent(req.rawBody, signature);
    } catch (err) {
      this.logger.warn(`Webhook signature verification failed: ${err instanceof Error ? err.message : err}`);
      throw new BadRequestException('Invalid webhook signature.');
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        const userId = session.client_reference_id;
        const stripeCustomer = session.customer as string;
        if (userId && stripeCustomer) {
          await this.db
            .insert(subscriptions)
            .values({ stripeCustomer, userId, active: true })
            .onConflictDoUpdate({
              target: subscriptions.stripeCustomer,
              set: { userId, active: true },
            });
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as any;
        const active = sub.status === 'active' || sub.status === 'trialing';
        await this.db
          .update(subscriptions)
          .set({
            active,
            expiresAt: sub.current_period_end
              ? new Date(sub.current_period_end * 1000)
              : null,
          })
          .where(eq(subscriptions.stripeCustomer, sub.customer as string));
        break;
      }
      default:
        // Any event type we didn't explicitly subscribe to in the Stripe
        // dashboard shouldn't reach here, but if it does, acknowledge
        // without acting rather than erroring — Stripe retries on non-2xx
        // responses, and retrying an event we deliberately ignore wastes
        // both sides' time.
        this.logger.log(`Received unhandled Stripe event type: ${event.type}`);
    }

    return { received: true };
  }
}
