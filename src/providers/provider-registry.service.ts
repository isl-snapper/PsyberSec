import { Injectable, BadRequestException } from '@nestjs/common';
import { GeminiProviderService } from './gemini-provider.service';
import { OpenRouterProviderService } from './openrouter-provider.service';
import type { LlmProvider, ProviderName } from './provider.types';

// Single lookup point: "give me the provider implementation for this name."
// Every detector service in this module depends on THIS, not on the two
// concrete provider services directly — that's what makes it possible for a
// detector to work with whichever provider the user picked, without an
// if/else chain duplicated in every detector file.

@Injectable()
export class ProviderRegistryService {
  private readonly providers: Partial<Record<ProviderName, LlmProvider>>;

  constructor(
    gemini: GeminiProviderService,
    openrouter: OpenRouterProviderService,
  ) {
    this.providers = { gemini, openrouter };
  }

  get(name: ProviderName): LlmProvider {
    const provider = this.providers[name];
    if (!provider) {
      throw new BadRequestException(`Unknown provider: ${name}`);
    }
    return provider;
  }
}
