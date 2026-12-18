import { Injectable, Logger } from '@nestjs/common';
import { EmbeddingService } from './embedding.service';
import { VectorStoreService } from './vector-store.service';
import type { CorpusName } from './rag.types';

// Loads reference examples into a corpus's vector table. This is meant to be
// called from a one-off seeding script (see scripts/seed-corpus.ts further
// down), not from an HTTP route — seeding is an admin/dev-time operation,
// not something end users trigger.
//
// The actual CONTENT of each corpus (real scam message examples, CWE/OWASP
// text, freelance scam patterns) is deliberately NOT hardcoded in this file.
// Module 2's job here is the seeding MECHANISM; populating each corpus with
// real reference data is a separate, content-focused task — see
// README_MODULE_2.md for what still needs to be sourced and fed through
// this service before each detector is actually useful.

@Injectable()
export class CorpusSeedService {
  private readonly logger = new Logger(CorpusSeedService.name);

  constructor(
    private readonly embeddings: EmbeddingService,
    private readonly vectorStore: VectorStoreService,
  ) {}

  async seedChunks(
    geminiApiKey: string,
    corpus: CorpusName,
    chunks: { content: string; sourceLabel: string }[],
  ): Promise<number> {
    let inserted = 0;
    for (const chunk of chunks) {
      const embedding = await this.embeddings.embed(geminiApiKey, chunk.content, 'RETRIEVAL_DOCUMENT');
      await this.vectorStore.insertChunk(corpus, chunk.content, chunk.sourceLabel, embedding);
      inserted++;
    }
    this.logger.log(`Seeded ${inserted} chunks into corpus "${corpus}".`);
    return inserted;
  }
}
