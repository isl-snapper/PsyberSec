import { Injectable, BadRequestException } from '@nestjs/common';
import { RagPipelineService } from '../rag/rag-pipeline.service';
import { ProviderKeysService } from '../providers/provider-keys.service';
import { ScanHistoryService } from './scan-history.service';
import type { ProviderName } from '../providers/provider.types';
import type { RagAnswer } from '../rag/rag.types';

const SYSTEM_PROMPT_INTRO = `You are a freelance job-scam detector. You will be shown a job
posting or message from a prospective client, along with reference material
describing known freelance scam patterns (requests to pay upfront for
"training" or "equipment", unrealistic pay for simple work, requests to move
communication off-platform immediately, stolen portfolio samples, checks that
bounce after the freelancer has already sent money back as "overpayment").
Explain findings the way an experienced freelancer would explain a red flag
to someone newer to the field.`;

@Injectable()
export class JobOfferService {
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
    const providerApiKey = await this.providerKeys.getKey(userId, provider);
    if (!providerApiKey) {
      throw new BadRequestException(`No ${provider} API key saved. Add one in settings first.`);
    }
    const embeddingKey =
      provider === 'gemini' ? providerApiKey : await this.providerKeys.getKey(userId, 'gemini');
    if (!embeddingKey) {
      throw new BadRequestException(
        'A Gemini API key is required for generating embeddings, even when using OpenRouter for the main response. Add one in settings.',
      );
    }

    const result = await this.rag.assess({
      corpus: 'job_offers',
      input: content,
      systemPromptIntro: SYSTEM_PROMPT_INTRO,
      provider,
      providerApiKey,
      generationModelId: modelId,
      geminiApiKeyForEmbedding: embeddingKey,
    });

    await this.scanHistory.record(userId, 'job_offer', content, result);
    return result;
  }
}
