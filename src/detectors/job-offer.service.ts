import { Injectable } from '@nestjs/common';
import { RagPipelineService } from '../rag/rag-pipeline.service';
import { getSharedGeminiApiKey } from '../providers/shared-gemini-key';
import { ScanHistoryService } from './scan-history.service';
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
    private readonly scanHistory: ScanHistoryService,
  ) {}

  async check(
    userId: string,
    content: string,
    modelId: string,
  ): Promise<RagAnswer> {
    const sharedGeminiApiKey = getSharedGeminiApiKey();

    const result = await this.rag.assess({
      corpus: 'job_offers',
      input: content,
      systemPromptIntro: SYSTEM_PROMPT_INTRO,
      provider: 'gemini',
      providerApiKey: sharedGeminiApiKey,
      generationModelId: modelId,
      geminiApiKeyForEmbedding: sharedGeminiApiKey,
    });

    await this.scanHistory.record(userId, 'job_offer', content, result);
    return result;
  }
}
