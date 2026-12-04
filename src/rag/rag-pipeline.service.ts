import { Injectable, BadRequestException } from '@nestjs/common';
import { ProviderRegistryService } from '../providers/provider-registry.service';
import { EmbeddingService } from './embedding.service';
import { VectorStoreService } from './vector-store.service';
import type { CorpusName, RagAnswer } from './rag.types';
import type { ProviderName } from '../providers/provider.types';

// The ONE retrieval+generation pipeline shared by all three detectors.
// A detector service (scam-message, code-vuln, job-offer) calls `assess()`
// with its own corpus name and a domain-specific prompt template — this
// file does the embedding, retrieval, prompt assembly, generation, and
// parsing, so none of that logic is duplicated three times.

interface AssessOptions {
  corpus: CorpusName;
  /** The raw text the user submitted (message, code, job post). */
  input: string;
  /** Domain-specific framing, e.g. "You are checking for freelance job scams." */
  systemPromptIntro: string;
  provider: ProviderName;
  providerApiKey: string;
  generationModelId: string;
  /** Needed separately because embeddings always go through Gemini — see embedding.service.ts. */
  geminiApiKeyForEmbedding: string;
}

@Injectable()
export class RagPipelineService {
  constructor(
    private readonly providers: ProviderRegistryService,
    private readonly embeddings: EmbeddingService,
    private readonly vectorStore: VectorStoreService,
  ) {}

  async assess(options: AssessOptions): Promise<RagAnswer> {
    if (!options.input || options.input.trim().length === 0) {
      throw new BadRequestException('No input provided to assess.');
    }

    const queryEmbedding = await this.embeddings.embed(
      options.geminiApiKeyForEmbedding,
      options.input,
    );

    const retrieved = await this.vectorStore.similaritySearch(options.corpus, queryEmbedding, 5);

    const contextBlock = retrieved.length
      ? retrieved
          .map((r, i) => `[${i + 1}] (source: ${r.sourceLabel})\n${r.content}`)
          .join('\n\n')
      : '(No closely matching reference patterns were found in the local corpus.)';

    const systemPrompt = `${options.systemPromptIntro}

You will be given a piece of user-submitted content, and a set of reference
patterns retrieved from a local knowledge base of known examples. Decide how
risky the submitted content is, using the reference patterns as your primary
evidence. Respond ONLY with a JSON object in exactly this shape, no other text:

{
  "riskLevel": "safe" | "suspicious" | "dangerous",
  "explanation": "A short, plain-language explanation a non-technical person can understand.",
  "matchedPatterns": ["short phrase describing each matching pattern found, if any"]
}`;

    const userPrompt = `Reference patterns retrieved from the local knowledge base:
${contextBlock}

---

Content to assess:
${options.input}`;

    const impl = this.providers.get(options.provider);
    const result = await impl.generate(options.providerApiKey, options.generationModelId, {
      systemPrompt,
      userPrompt,
      jsonSchemaHint: 'riskLevel, explanation, matchedPatterns',
      temperature: 0.1, // low temperature: we want consistent classification, not creative variation
      maxOutputTokens: 512,
    });

    const parsed = this.parseModelJson(result.text);

    return {
      riskLevel: parsed.riskLevel,
      explanation: parsed.explanation,
      matchedPatterns: parsed.matchedPatterns ?? [],
      retrievedSources: retrieved.map((r) => r.sourceLabel),
    };
  }

  private parseModelJson(text: string): {
    riskLevel: 'safe' | 'suspicious' | 'dangerous';
    explanation: string;
    matchedPatterns?: string[];
  } {
    // Models sometimes wrap JSON in markdown code fences despite instructions
    // not to — strip those defensively before parsing.
    const cleaned = text.replace(/^```(json)?/im, '').replace(/```$/m, '').trim();
    try {
      const parsed = JSON.parse(cleaned);
      const riskLevel = ['safe', 'suspicious', 'dangerous'].includes(parsed.riskLevel)
        ? parsed.riskLevel
        : 'suspicious'; // fail toward caution, never silently "safe" on a parse ambiguity
      return {
        riskLevel,
        explanation: String(parsed.explanation ?? 'No explanation returned by the model.'),
        matchedPatterns: Array.isArray(parsed.matchedPatterns) ? parsed.matchedPatterns : [],
      };
    } catch {
      // If the model truly failed to return valid JSON, we still owe the
      // user a verdict — default to "suspicious" rather than crashing the
      // request, and surface the raw text so it's not silently lost.
      return {
        riskLevel: 'suspicious',
        explanation: `The model's response could not be parsed as structured data. Raw response: ${text.slice(0, 300)}`,
      };
    }
  }
}
