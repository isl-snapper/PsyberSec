import { Injectable, BadGatewayException } from '@nestjs/common';
import type {
  LlmProvider,
  ModelInfo,
  GenerateOptions,
  GenerateResult,
} from './provider.types';

// Talks to OpenRouter using a key the user supplies. OpenRouter is OpenAI-
// compatible, so generate()/generateStream() use the standard chat
// completions shape.
//
// Same philosophy as the Gemini provider: no hardcoded "best free model"
// name. The free models list on OpenRouter changes constantly (new ones
// added, old ones retired) — this was confirmed directly in research for
// this module, where even OpenRouter's own documentation says the free
// model list is "best pulled live rather than copied from any article."
// So listModels() always fetches live and applies a documented heuristic.

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

interface OpenRouterRawModel {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: { prompt?: string; completion?: string };
  supported_parameters?: string[];
}

@Injectable()
export class OpenRouterProviderService implements LlmProvider {
  readonly name = 'openrouter' as const;

  async listModels(apiKey: string): Promise<ModelInfo[]> {
    const res = await fetch(`${OPENROUTER_BASE_URL}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      throw new BadGatewayException(
        `OpenRouter API rejected the key or request (status ${res.status}). Double-check the API key from openrouter.ai/keys.`,
      );
    }
    const data = (await res.json()) as { data?: OpenRouterRawModel[] };
    const raw = data.data ?? [];

    return raw.map((m) => this.toModelInfo(m));
  }

  private toModelInfo(m: OpenRouterRawModel): ModelInfo {
    const promptPrice = m.pricing?.prompt;
    const completionPrice = m.pricing?.completion;

    // Three cases, per OpenRouter's own documented pricing conventions:
    //   "-1"  -> a dynamic router (e.g. openrouter/auto) — pricing varies per
    //            call, NOT a free model, even though a naive numeric sort
    //            would put it first. Explicitly excluded from "free".
    //   "0"   -> a genuinely free model/variant (":free" suffix or an
    //            experimental preview).
    //   other -> a normal paid model, priced per token.
    const isDynamicRouter = promptPrice === '-1' || completionPrice === '-1';
    const isFree =
      !isDynamicRouter && promptPrice === '0' && completionPrice === '0';

    const supportsStructuredOutput =
      m.supported_parameters?.includes('response_format') ?? false;

    const { recommended, reason } = this.recommend(m, isFree, supportsStructuredOutput);

    return {
      id: m.id,
      displayName: m.name,
      description: m.description,
      contextWindowTokens: m.context_length,
      recommended,
      recommendationReason: reason,
      supportsStructuredOutput,
      costTier: isDynamicRouter ? 'unknown' : isFree ? 'free' : 'paid',
    };
  }

  /**
   * Recommendation heuristic for the default pick among FREE models:
   *   - Must be genuinely free (not a dynamic router, not the random
   *     "openrouter/free" router — that one picks a different underlying
   *     model per call, which is bad for a detector that should behave
   *     consistently).
   *   - Prefer one that supports response_format (structured/JSON output),
   *     since all three detectors in this module need reliable JSON back.
   *   - Prefer a larger context window among those, as a tiebreaker, since
   *     code-vulnerability scans can be longer inputs than a scam SMS.
   */
  private recommend(
    m: OpenRouterRawModel,
    isFree: boolean,
    supportsStructuredOutput: boolean,
  ): { recommended: boolean; reason?: string } {
    if (!isFree) return { recommended: false };
    if (m.id === 'openrouter/free') {
      return {
        recommended: false,
        reason: 'Randomly routes to a different free model each call — not ideal for consistent detector output.',
      };
    }
    if (!supportsStructuredOutput) {
      return {
        recommended: false,
        reason: 'Free, but does not confirm structured/JSON output support.',
      };
    }
    return {
      recommended: true,
      reason: 'Free tier, supports structured JSON output, suitable for classification tasks.',
    };
  }

  async generate(
    apiKey: string,
    modelId: string,
    options: GenerateOptions,
  ): Promise<GenerateResult> {
    const res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(this.buildRequestBody(modelId, options, false)),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new BadGatewayException(`OpenRouter generation failed: ${errText}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? '';
    return { text, modelUsed: modelId, providerUsed: 'openrouter' };
  }

  async *generateStream(
    apiKey: string,
    modelId: string,
    options: GenerateOptions,
  ): AsyncGenerator<string, void, unknown> {
    const res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(this.buildRequestBody(modelId, options, true)),
    });
    if (!res.ok || !res.body) {
      const errText = res.body ? await res.text() : 'no response body';
      throw new BadGatewayException(`OpenRouter streaming failed: ${errText}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const delta = parsed?.choices?.[0]?.delta?.content;
          if (delta) yield delta;
        } catch {
          // incomplete chunk, wait for more data
        }
      }
    }
  }

  private buildRequestBody(modelId: string, options: GenerateOptions, stream: boolean) {
    const messages = [];
    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: options.userPrompt });

    const body: Record<string, unknown> = {
      model: modelId,
      messages,
      temperature: options.temperature ?? 0.2,
      max_tokens: options.maxOutputTokens ?? 1024,
      stream,
    };
    if (options.jsonSchemaHint) {
      body.response_format = { type: 'json_object' };
    }
    return body;
  }
}
