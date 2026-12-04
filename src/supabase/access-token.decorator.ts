import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

// Pulls the raw bearer token out of the Authorization header so a route can
// pass it to SupabaseService.forUser(token). The auth guard (registered
// globally by AuthenticationModule) has already verified this token by the
// time a route handler runs — this decorator just re-reads the same header
// to hand the token itself to the handler, since the guard only exposes the
// decoded claims via @CurrentUser(), not the raw token string.

export const AccessToken = createParamDecorator(
  (_: unknown, context: ExecutionContext) => {
    const { authorization } = context.switchToHttp().getRequest().headers;
    return authorization?.replace(/^Bearer /i, '');
  },
);
