import { Module } from '@nestjs/common';
import { GeminiProviderService } from './gemini-provider.service';
import { OpenRouterProviderService } from './openrouter-provider.service';
import { ProviderRegistryService } from './provider-registry.service';
import { ProviderKeysController } from './provider-keys.controller';
import { ProviderKeysService } from './provider-keys.service';

// This module owns EVERYTHING related to "which LLM do we call, and with
// whose API key". Modules downstream (the three detectors in this same
// module, and anything in later modules that needs an LLM) should depend on
// ProviderRegistryService, never on GeminiProviderService or
// OpenRouterProviderService directly — the registry is what lets a detector
// stay provider-agnostic.

@Module({
  controllers: [ProviderKeysController],
  providers: [
    GeminiProviderService,
    OpenRouterProviderService,
    ProviderRegistryService,
    ProviderKeysService,
  ],
  exports: [ProviderRegistryService, ProviderKeysService],
})
export class ProvidersModule {}
