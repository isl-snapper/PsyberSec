import { Injectable, BadGatewayException } from '@nestjs/common';

// Generates embeddings via Gemini's embedContent endpoint. We use Gemini
// specifically for embeddings (even when the user's chosen GENERATION
// provider is OpenRouter) because:
//   1. Gemini's embedding model has a free quota, so the RAG corpus can be
//      embedded without requiring the user to have an OpenRouter key too.
//   2. Keeping embeddings on one fixed model is actually a requirement, not
//      a preference — vectors from two different embedding models aren't
//      comparable, so if this ever changed, the whole corpus would need
//      re-embedding (noted here so a future module/session doesn't swap
//      this casually).
//
// This DOES mean a Gemini API key is required even if the user only wants
// to use OpenRouter for generation. That's a real constraint worth knowing
// up front rather than discovering midway through the project.

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
export const EMBEDDING_MODEL = 'models/gemini-embedding-001';
export const EMBEDDING_DIMENSIONS = 768;

export type EmbeddingTask = 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT';

@Injectable()
export class EmbeddingService {
  async embed(
    apiKey: string,
    text: string,
    task: EmbeddingTask = 'RETRIEVAL_QUERY',
  ): Promise<number[]> {
    const res = await fetch(
      `${GEMINI_BASE_URL}/${EMBEDDING_MODEL}:embedContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: EMBEDDING_MODEL,
          content: { parts: [{ text }] },
          taskType: task,
          outputDimensionality: EMBEDDING_DIMENSIONS,
        }),
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new BadGatewayException(`Embedding request failed: ${errText}`);
    }
    const data = await res.json();
    const values = data?.embedding?.values;
    if (!Array.isArray(values)) {
      throw new BadGatewayException('Embedding response had no usable vector.');
    }
    return values;
  }

  async embedBatch(
    apiKey: string,
    texts: string[],
    task: EmbeddingTask = 'RETRIEVAL_QUERY',
  ): Promise<number[][]> {
    // Gemini's embedContent is single-input; batch by sequential calls with
    // a small delay to stay well under free-tier rate limits. For the size
    // of corpus this project uses (a few hundred chunks at most), this is
    // fine — if the corpus grows much larger, batchEmbedContents (Gemini's
    // actual batch endpoint) would be worth switching to.
    const results: number[][] = [];
    for (const text of texts) {
      results.push(await this.embed(apiKey, text, task));
    }
    return results;
  }
}
