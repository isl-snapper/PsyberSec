import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

// A minimal, dependency-free in-memory rate limiter. Good enough for a
// single-instance local/dev deployment (exactly this project's scope — see
// GUARD_PROJECT_SPEC.md: no hosting/CI-CD here). Modules 2 and 5 apply this
// to LLM-calling routes and login routes respectively, since those are the
// two kinds of endpoint that are expensive or abusable if hit repeatedly.
//
// NOTE: this state is per-process and resets on restart. If this project
// were ever deployed across multiple instances, this would need to move to
// a shared store (Redis) — exactly the kind of thing the project spec's
// "deferred to FOCP" deployment learning would surface. Documented here on
// purpose so that's not a silent gap.

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

const hitLog = new Map<string, number[]>();

export function RateLimit(options: RateLimitOptions) {
  @Injectable()
  class RateLimitGuardImpl implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const req = context.switchToHttp().getRequest();
      // Keyed by user id when authenticated, falling back to IP for
      // not-yet-authenticated routes like login itself.
      const key = req.user?.id ?? req.ip ?? 'anonymous';
      const now = Date.now();
      const windowStart = now - options.windowMs;

      const hits = (hitLog.get(key) ?? []).filter((t) => t > windowStart);
      hits.push(now);
      hitLog.set(key, hits);

      if (hits.length > options.maxRequests) {
        throw new HttpException(
          'Too many requests. Please slow down.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      return true;
    }
  }
  return RateLimitGuardImpl;
}
