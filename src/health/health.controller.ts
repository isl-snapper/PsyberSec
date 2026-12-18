import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

// Public (no auth required) — lets you confirm the server is up at all
// before worrying about whether auth is configured correctly. Useful while
// wiring together Modules 2-5 later: if /health fails, the problem is
// startup/config, not auth.

@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check() {
    return { status: 'ok', app: 'PsyberSec', time: new Date().toISOString() };
  }
}
