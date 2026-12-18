import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';

import { appConfig } from './config/app.config';
import { SupabaseAuth } from './supabase/supabase-auth.strategy';
import { SupabaseService } from './supabase/supabase.service';
import { MeController } from './me/me.controller';
import { HealthController } from './health/health.controller';
import { ProvidersModule } from './providers/providers.module';
import { RagModule } from './rag/rag.module';
import { DetectorsModule } from './detectors/detectors.module';
import { FileSafetyModule } from './file-safety/file-safety.module';
import { WifiModule } from './wifi/wifi.module';
import { ReconModule } from './recon/recon.module';
import { VaultModule } from './vault/vault.module';
import { BillingModule } from './billing/billing.module';
import { BrowserModule } from './browser/browser.module';

// FINAL app module — this is the file that actually wires together every
// module across this whole project (1 through 5). This is the "main files
// with shared feature code last" file requested for this module: every
// feature in PsyberSec's backend is reachable through this one file's
// imports array, in the order they were built.
//
// Module boundaries, for anyone picking this project up fresh:
//   Module 1 — SupabaseAuth, SupabaseService, Drizzle wiring, shared schema
//              (profiles, scan_history, subscriptions), hashing utils,
//              rate-limit guard. Everything below depends on this.
//   Module 2 — ProvidersModule (Gemini/OpenRouter, user-supplied keys),
//              RagModule (shared pipeline + pgvector), DetectorsModule
//              (scam message / code vuln / job offer).
//   Module 3 — FileSafetyModule (static analysis + VirusTotal hash lookup +
//              metadata cleaner). Never executes uploaded files.
//   Module 4 — WifiModule (current Wi-Fi connection safety check + speed test),
//              ReconModule (WHOIS/DNS/SSL/security headers).
//   Module 5 — VaultModule (zero-knowledge password vault + TOTP),
//              BillingModule (Stripe test-mode checkout + webhook).
//
// No module reaches into another's internals directly — each exposes only
// what others need via its own exported providers (see each module's own
// .module.ts for its exports array) or communicates through the shared
// database schema (e.g. ScanHistoryService, used by Modules 2, 3).

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
    }),
    AuthenticationModule.forRoot({}),
    DrizzleModule.forRoot({
      drizzle,
      connection: {
        connectionString: process.env.DATABASE_URL!,
        max: 4,
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 5_000,
      },
    }),
    ProvidersModule,
    RagModule,
    DetectorsModule,
    FileSafetyModule,
    WifiModule,
    ReconModule,
    VaultModule,
    BillingModule,
    BrowserModule,
  ],
  controllers: [MeController, HealthController],
  providers: [SupabaseAuth, SupabaseService],
})
export class AppModule {}
