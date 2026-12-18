import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';

// Verifies the access token Supabase Auth issued, using Supabase's published
// public keys (JWKS). This means PsyberSec's backend never needs to share a
// secret with Supabase to know who is calling — it just checks the signature,
// issuer, and audience on every request.
//
// This is what makes *every* login method (email/password, Google OAuth,
// magic link, whatever Supabase supports) work identically on our side: the
// frontend always ends up with the same kind of Supabase access token
// regardless of how the user signed in, and this file is the only place that
// verifies it.

export interface SupabaseUser {
  id: string;
  email?: string;
  role?: string;
}

@Injectable()
export class SupabaseAuth extends JwtBearerProvider<SupabaseUser> {
  constructor(registry: AuthenticationRegistry) {
    super({
      jwks: `${process.env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
      issuer: process.env.SUPABASE_AUTH_ISSUER ?? `${process.env.SUPABASE_URL}/auth/v1`,
      audience: 'authenticated',
    });
    registry.registerProvider(this);
  }

  validate(claims: JwtClaims) {
    if (!claims.sub) {
      return null;
    }
    const { email, app_metadata } = claims as JwtClaims & {
      email?: string;
      app_metadata?: { role?: string };
    };
    return { id: claims.sub, email, role: app_metadata?.role };
  }
}
