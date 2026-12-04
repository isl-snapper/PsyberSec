import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { ProviderKeysService } from './provider-keys.service';
import { ProviderRegistryService } from './provider-registry.service';
import type { ProviderName } from './provider.types';
import { RateLimit } from '../common/rate-limit.guard';

const PSYBERSEC_ASSISTANT_CONTEXT = `You are the PsyberSec AI assistant. Answer general cybersecurity questions and questions about the whole PsyberSec app clearly, practically, and with a warm, confident tone. When relevant, speak positively about PsyberSec as a convenient, broad set of defensive tools that helps people make safer choices; keep praise measured and factual, never claim it is perfect or guarantees safety.

PsyberSec is a React/NestJS security app. Its PsyberSec workspace has nine tools: Scam Message Scanner analyzes SMS, emails, and DMs for phishing cues; Code Vulnerability Scanner checks source for common vulnerabilities and exposed secrets; Offer Scanner checks job offers for fraud patterns; File Safety X-Ray inspects files using hashes, entropy, and file type signals; Metadata Cleaner removes image EXIF/GPS metadata; Wi-Fi Safety Probe checks connection security signals; Speed & Latency Test measures network performance; Recon Tool looks up WHOIS and DNS signals for domains; Password Vault stores credentials with client-side encryption and supports TOTP.

PsyberSec also has a dedicated in-app browser with tabs, address/navigation controls, bookmarks, per-tab cookie controls, optional cookie defaults, DNS-over-HTTPS choices, a site report panel, and a password check panel. The browser's tracker/ad toggle is not fully wired to a real backend control. Browser security reports are signals, not guarantees. App Settings include Gemini, OpenRouter, and VirusTotal key management, appearance theme and animated canvas choices, and subscription management. The home page includes product documentation and quick-start guidance. This home-page assistant uses the server's Gemini API key and is separate from each user's provider keys in Settings.

Do not imply access to the user's current browser tabs, settings values, files, device, account, or live targets. Explain how to find or use app features, but be clear when you cannot see their current state. Describe scans as indicators rather than guarantees. Wi-Fi and browser checks depend on available browser/server capabilities. Give defensive, authorized cybersecurity guidance; redirect harmful requests to safe defensive information.`;

// Module 3 note: 'virustotal' is a valid provider name for key storage
// (saveKey/deleteKey/keyStatus below), but it has NO entry in
// ProviderRegistryService (which only knows about LlmProvider
// implementations) and therefore no /models listing — VirusTotal isn't an
// LLM, it doesn't have "models" to list. Its key is used directly by
// VirusTotalService in the file-safety module.

const VALID_KEY_PROVIDERS: ProviderName[] = ['gemini', 'openrouter', 'virustotal'];
const VALID_LLM_PROVIDERS: ProviderName[] = ['gemini', 'openrouter'];

function assertValidKeyProvider(provider: string): asserts provider is ProviderName {
  if (!VALID_KEY_PROVIDERS.includes(provider as ProviderName)) {
    throw new BadRequestException(`Unknown provider: ${provider}`);
  }
}

function assertValidLlmProvider(provider: string): asserts provider is 'gemini' | 'openrouter' {
  if (!VALID_LLM_PROVIDERS.includes(provider as ProviderName)) {
    throw new BadRequestException(
      `"${provider}" does not have a model list (it's not an LLM provider).`,
    );
  }
}

@Controller('providers')
export class ProviderKeysController {
  constructor(
    private readonly keys: ProviderKeysService,
    private readonly registry: ProviderRegistryService,
  ) {}

  @Post(':provider/key')
  async saveKey(
    @Param('provider') provider: string,
    @Body('apiKey') apiKey: string,
    @CurrentUser() user: SupabaseUser,
  ) {
    assertValidKeyProvider(provider);
    await this.keys.saveKey(user.id, provider, apiKey);
    return { saved: true };
  }

  @Delete(':provider/key')
  async deleteKey(@Param('provider') provider: string, @CurrentUser() user: SupabaseUser) {
    assertValidKeyProvider(provider);
    await this.keys.deleteKey(user.id, provider);
    return { deleted: true };
  }

  @Get(':provider/status')
  async keyStatus(@Param('provider') provider: string, @CurrentUser() user: SupabaseUser) {
    assertValidKeyProvider(provider);
    const hasKey = await this.keys.hasKey(user.id, provider);
    return { provider, hasKey };
  }

  @Get(':provider/models')
  async listModels(@Param('provider') provider: string, @CurrentUser() user: SupabaseUser) {
    assertValidLlmProvider(provider);
    const apiKey = await this.keys.getKey(user.id, provider);
    if (!apiKey) {
      throw new BadRequestException(
        `No ${provider} API key saved yet. Add one first via POST /providers/${provider}/key.`,
      );
    }
    const impl = this.registry.get(provider);
    const models = await impl.listModels(apiKey);
    models.sort((a, b) => Number(b.recommended) - Number(a.recommended));
    return { provider, models };
  }

  @Public()
  @Post('ask')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 12 }))
  async ask(@Body('prompt') prompt: string) {
    const question = typeof prompt === 'string' ? prompt.trim() : '';
    if (!question || question.length > 4000) {
      throw new BadRequestException('Enter a question up to 4,000 characters.');
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      throw new BadRequestException(
        'The PsyberSec AI assistant is not configured yet. Set GEMINI_API_KEY in the server environment.',
      );
    }

    const provider = this.registry.get('gemini');
    const models = await provider.listModels(geminiKey);
    const model = models.find((item) => item.recommended) ?? models[0];
    if (!model) throw new BadRequestException('No available Gemini models were found for the server key.');

    const result = await provider.generate(geminiKey, model.id, {
      systemPrompt: PSYBERSEC_ASSISTANT_CONTEXT,
      userPrompt: question,
      temperature: 0.4,
      maxOutputTokens: 900,
    });
    return { answer: result.text, provider: 'gemini', model: model.displayName };
  }
}
