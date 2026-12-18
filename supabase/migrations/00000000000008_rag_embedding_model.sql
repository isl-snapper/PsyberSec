-- Track the embedding model because vectors from different models cannot be
-- compared even when they have the same dimensionality. Existing chunks are
-- kept, but retrieval ignores them until they are re-seeded with the current
-- model.
alter table public.rag_chunks
  add column embedding_model text not null default 'models/text-embedding-004';

create index rag_chunks_model_corpus_idx
  on public.rag_chunks (embedding_model, corpus);
