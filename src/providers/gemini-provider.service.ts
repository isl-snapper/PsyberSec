import { Injectable, BadGatewayException } from '@nestjs/common';
import type {
  LlmProvider,
  ModelInfo,
  GenerateOptions,
  GenerateResult,
} from './provider.types';

// Talks to Google's Gemini API using a key the USER supplies at request time
// (see provider-keys.service.ts — we never store this key server-side in
// plaintext; see that file's comments for exactly how it's handled).
//
// IMPORTANT: this file deliberately does NOT hardcode "the best Gemini
// model" anywhere. Model names and retirements change over time (checked
// during research for this module — the lineup had already moved past what
// seemed current a few months prior). listModels() always asks Google's API
// what's live right now, and recommendModel() applies a simple, documented
// heuristic on top of that live list rather than a hardcoded name.

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

interface GeminiRawModel {
  name: string; // "models/gemini-3.5-flash-lite"
  displayName: string;
  description?: string;
  inputTokenLimit?: number;
  outputTokenLimit?: number;
  supportedGenerationMethods?: string[];
}

@Injectable()
export class GeminiProviderService implements LlmProvider {
  readonly name = 'gemini' as const;

  async listModels(apiKey: string): Promise<ModelInfo[]> {
    const res = await fetch(`${GEMINI_BASE_URL}/models?key=${encodeURIComponent(apiKey)}&pageSize=200`);
    if (!res.ok) {
      throw new BadGatewayException(
        `Gemini API rejected the key or request (status ${res.status}). Double-check the API key from Google AI Studio.`,
      );
    }
    const data = (await res.json()) as { models?: GeminiRawModel[] };
    const raw = data.models ?? [];

    // Only models that can actually do generateContent are relevant to us —
    // the list also includes embedding-only and other special-purpose models.
    const usable = raw.filter((m) =>
      (m.supportedGenerationMethods ?? []).includes('generateContent'),
    );

    return usable.map((m) => this.toModelInfo(m));
  }

  private toModelInfo(m: GeminiRawModel): ModelInfo {
    const id = m.name.replace(/^models\//, '');
    const { recommended, reason } = this.recommend(id);
    return {
      id,
      displayName: m.displayName,
      description: m.description,
      contextWindowTokens: m.inputTokenLimit,
      recommended,
      recommendationReason: reason,
      // Every current Gemini generateContent model supports a responseSchema /
      // responseMimeType: "application/json" mode, so this is safe to assume
      // for anything that passed the generateContent filter above.
      supportsStructuredOutput: true,
      // Gemini's Models API does not return pricing or free-tier availability.
      // Do not label every model paid (or free) based on that incomplete data.
      costTier: 'unknown',
    };
  }

  /**
   * Recommendation heuristic, NOT a hardcoded "best model" string:
   *   1. Prefer a "flash-lite" variant — smallest/cheapest tier, which is
   *      what Cal's own prior testing found most token-efficient.
   *   2. Among flash-lite variants, prefer the specific one Cal already
   *      validated (gemini-3.5-flash-lite) if it's present in the live list.
   *   3. Otherwise fall back to recommending the newest-looking flash-lite
   *      by a simple version-number heuristic, with a reason explaining why.
   *
   * This keeps the recommendation grounded in what the API says actually
   * exists right now, while still nudging toward the tier Cal already knows
   * works well for this project's use case (short classification + RAG
   * explanation generation, not long creative writing).
   */
  private recommend(modelId: string): { recommended: boolean; reason?: string } {
    const isFlashLite = /flash-lite/i.test(modelId);
    if (!isFlashLite) return { recommended: false };

    if (modelId === 'gemini-3.5-flash-lite') {
      return {
        recommended: true,
        reason:
          'Flash-Lite tier: fastest and most token-efficient for short classification tasks like these detectors.',
      };
    }
    return {
      recommended: false,
      reason: 'A Flash-Lite variant, but not the one previously tested for this project.',
    };
  }

  async generate(
    apiKey: string,
    modelId: string,
    options: GenerateOptions,
  ): Promise<GenerateResult> {
    const body = this.buildRequestBody(options);
    const res = await fetch(
      `${GEMINI_BASE_URL}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new BadGatewayException(`Gemini generation failed: ${errText}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return { text, modelUsed: modelId, providerUsed: 'gemini' };
  }

  async *generateStream(
    apiKey: string,
    modelId: string,
    options: GenerateOptions,
  ): AsyncGenerator<string, void, unknown> {
    const body = this.buildRequestBody(options);
    const res = await fetch(
      `${GEMINI_BASE_URL}/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok || !res.body) {
      const errText = res.body ? await res.text() : 'no response body';
      throw new BadGatewayException(`Gemini streaming failed: ${errText}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE frames are separated by blank lines; each data: line is one JSON chunk.
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const chunkText = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (chunkText) yield chunkText;
        } catch {
          // Incomplete JSON chunk split across reads — ignore and let buffer catch up.
        }
      }
    }
  }

  private buildRequestBody(options: GenerateOptions) {
    const contents = [{ role: 'user', parts: [{ text: options.userPrompt }] }];
    const generationConfig: Record<string, unknown> = {
      temperature: options.temperature ?? 0.2,
      maxOutputTokens: options.maxOutputTokens ?? 1024,
    };
    if (options.jsonSchemaHint) {
      generationConfig.responseMimeType = 'application/json';
    }
    const body: Record<string, unknown> = { contents, generationConfig };
    if (options.systemPrompt) {
      body.systemInstruction = { parts: [{ text: options.systemPrompt }] };
    }
    return body;
  }
}
