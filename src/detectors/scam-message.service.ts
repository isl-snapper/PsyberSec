import { Injectable } from '@nestjs/common';
import { RagPipelineService } from '../rag/rag-pipeline.service';
import { ScanHistoryService } from './scan-history.service';
import { getSharedGeminiApiKey } from '../providers/shared-gemini-key';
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
    private readonly scanHistory: ScanHistoryService,
  ) {}

  async check(
    userId: string,
    content: string,
    modelId: string,
  ): Promise<RagAnswer> {
    const sharedGeminiApiKey = getSharedGeminiApiKey();

    const result = await this.rag.assess({
      corpus: 'scam_messages',
      input: content,
      systemPromptIntro: SYSTEM_PROMPT_INTRO,
      provider: 'gemini',
      providerApiKey: sharedGeminiApiKey,
      generationModelId: modelId,
      geminiApiKeyForEmbedding: sharedGeminiApiKey,
    });

    await this.scanHistory.record(userId, 'scam_message', content, result);
    return result;
  }
}
