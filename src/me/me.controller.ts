import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';

// Simplest possible authenticated route, useful as both a real endpoint
// (the frontend can call this right after login to confirm who's signed in)
// and a smoke test: if this returns the right user, the whole auth chain
// (frontend -> Supabase -> JWKS verification -> guard -> here) is working.

@Controller('me')
export class MeController {
  @Get()
  me(@CurrentUser() user: SupabaseUser) {
    return user;
  }
}
