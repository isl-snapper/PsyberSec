import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { CorpusName, RetrievedChunk } from './rag.types';
import { EMBEDDING_MODEL } from './embedding.service';

// Thin wrapper around pgvector similarity search. Uses raw SQL via Drizzle's
// sql`` tag rather than the query builder, because cosine-distance ordering
// with the <=> operator isn't expressible through Drizzle's typed query
// builder in a clean way for this use case.
//
// All three corpora live in ONE table (rag_chunks), distinguished by the
// `corpus` column, rather than three separate tables — this is what lets
// Modules elsewhere add a fourth corpus later (e.g. Module 3's malware
// pattern corpus) without new migrations, just a new corpus name.

@Injectable()
export class VectorStoreService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async insertChunk(
    corpus: CorpusName,
    content: string,
    sourceLabel: string,
    embedding: number[],
  ): Promise<void> {
    const vectorLiteral = `[${embedding.join(',')}]`;
    await this.db.execute(sql`
      insert into public.rag_chunks (corpus, content, source_label, embedding, embedding_model)
      values (${corpus}, ${content}, ${sourceLabel}, ${vectorLiteral}::vector, ${EMBEDDING_MODEL})
    `);
  }

  async similaritySearch(
    corpus: CorpusName,
    queryEmbedding: number[],
    topK: number = 5,
  ): Promise<RetrievedChunk[]> {
    const vectorLiteral = `[${queryEmbedding.join(',')}]`;
    const result = await this.db.execute(sql`
      select
        id,
        content,
        source_label,
        1 - (embedding <=> ${vectorLiteral}::vector) as similarity
      from public.rag_chunks
      where corpus = ${corpus}
        and embedding_model = ${EMBEDDING_MODEL}
      order by embedding <=> ${vectorLiteral}::vector
      limit ${topK}
    `);
    // drizzle's raw execute() returns a driver-shaped result; rows live
    // under .rows for node-postgres.
    const rows = (result as unknown as { rows: Record<string, unknown>[] }).rows;
    return rows.map((r) => ({
      id: String(r.id),
      content: String(r.content),
      sourceLabel: String(r.source_label),
      similarity: Number(r.similarity),
    }));
  }

  async countChunks(corpus: CorpusName): Promise<number> {
    const result = await this.db.execute(sql`
      select count(*)::int as count from public.rag_chunks where corpus = ${corpus}
    `);
    const rows = (result as unknown as { rows: { count: number }[] }).rows;
    return rows[0]?.count ?? 0;
  }
}
