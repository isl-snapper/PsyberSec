// Shared vocabulary for the whole provider layer. Every provider
// implementation (Gemini, OpenRouter, and any future one) speaks in these
// types, so the rest of the app (detectors, RAG pipeline) never needs to
// know which actual provider it's talking to.
//
// Module 3 adds 'virustotal' as a third provider NAME, but note: VirusTotal
// is NOT an LlmProvider (it doesn't generate text or list "models" in the
// same sense) — it's a separate hash-reputation key stored through the same
// ProviderKeysService mechanism, since that service's encrypted storage
// pattern applies equally well to any per-user API key, not just LLM ones.
// See provider-keys.service.ts's saveKey/getKey, which were written generic
// enough to already support this without changes.

export type ProviderName = 'gemini' | 'openrouter' | 'virustotal';

export interface ModelInfo {
  /** The exact string to send back to the provider's API when calling this model. */
  id: string;
  /** Human-readable name for the UI, e.g. "Gemini 3.5 Flash-Lite". */
  displayName: string;
  description?: string;
  contextWindowTokens?: number;
  /** True for models we're specifically recommending as a good default. */
  recommended: boolean;
  /** Why it's recommended (or not) — shown in the UI as a one-line reason. */
  recommendationReason?: string;
  /** True if we could confirm this model supports forced structured/JSON output. */
  supportsStructuredOutput?: boolean;
  costTier: 'free' | 'paid' | 'unknown';
}

export interface GenerateOptions {
  systemPrompt?: string;
  userPrompt: string;
  /** When set, the provider is asked to return JSON matching roughly this shape description. */
  jsonSchemaHint?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GenerateResult {
  text: string;
  modelUsed: string;
  providerUsed: ProviderName;
}

export interface LlmProvider {
  readonly name: ProviderName;
  listModels(apiKey: string): Promise<ModelInfo[]>;
  generate(apiKey: string, modelId: string, options: GenerateOptions): Promise<GenerateResult>;
  generateStream(
    apiKey: string,
    modelId: string,
    options: GenerateOptions,
  ): AsyncGenerator<string, void, unknown>;
}
