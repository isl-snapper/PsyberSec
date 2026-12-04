import { Injectable } from '@nestjs/common';
import { RagPipelineService } from '../rag/rag-pipeline.service';
import { ProviderKeysService } from '../providers/provider-keys.service';
import { ScanHistoryService } from './scan-history.service';
import { BadRequestException } from '@nestjs/common';
import type { ProviderName } from '../providers/provider.types';
import type { RagAnswer } from '../rag/rag.types';

const SYSTEM_PROMPT_INTRO = `You are a scam-message detector helping an everyday person (not a
security expert) figure out if a text message, email, or chat message they
received is a scam. Common patterns include: fake delivery/bank/government
alerts creating urgency, requests for OTPs/PINs/passwords, too-good-to-be-true
prizes, impersonation of real organizations, and suspicious links.`;

@Injectable()
export class ScamMessageService {
  constructor(
    private readonly rag: RagPipelineService,
    private readonly providerKeys: ProviderKeysService,
    private readonly scanHistory: ScanHistoryService,
  ) {}

  async check(
    userId: string,
    content: string,
    provider: ProviderName,
    modelId: string,
  ): Promise<RagAnswer> {
    const [providerApiKey, geminiKeyForEmbedding] = await Promise.all([
      this.providerKeys.getKey(userId, provider),
      provider === 'gemini'
        ? Promise.resolve(null) // will reuse providerApiKey below
        : this.providerKeys.getKey(userId, 'gemini'),
    ]);

    if (!providerApiKey) {
      throw new BadRequestException(`No ${provider} API key saved. Add one in settings first.`);
    }
    const embeddingKey = provider === 'gemini' ? providerApiKey : geminiKeyForEmbedding;
    if (!embeddingKey) {
      throw new BadRequestException(
        'A Gemini API key is required for generating embeddings, even when using OpenRouter for the main response. Add one in settings.',
      );
    }

    const result = await this.rag.assess({
      corpus: 'scam_messages',
      input: content,
      systemPromptIntro: SYSTEM_PROMPT_INTRO,
      provider,
      providerApiKey,
      generationModelId: modelId,
      geminiApiKeyForEmbedding: embeddingKey,
    });

    await this.scanHistory.record(userId, 'scam_message', content, result);
    return result;
  }
}
