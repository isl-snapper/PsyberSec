-- PsyberSec: shared vector table for all three RAG corpora used by Module 2's
-- detectors. One table, partitioned logically by `corpus`, rather than three
-- separate tables — see src/rag/vector-store.service.ts for why.
--
-- text-embedding-004 (the Gemini embedding model this project standardizes
-- on — see src/rag/embedding.service.ts) produces 768-dimension vectors.

create table public.rag_chunks (
  id uuid primary key default gen_random_uuid(),
  corpus text not null, -- 'scam_messages' | 'code_vulnerabilities' | 'job_offers'
  content text not null,
  source_label text not null, -- e.g. "CWE-89", "public scam SMS dataset #412"
  embedding vector(768) not null,
  created_at timestamptz not null default now()
);

-- No row level security needed in the traditional per-user sense — this is
-- shared reference data, not user data. Still enabled with no policy so the
-- browser's publishable key can't read it directly; only the server should
-- ever query this table.
alter table public.rag_chunks enable row level security;

create index rag_chunks_corpus_idx on public.rag_chunks (corpus);

-- HNSW index for fast approximate nearest-neighbor search. Built after some
-- data exists ideally, but harmless to create empty — pgvector will just
-- populate it as rows are inserted.
create index rag_chunks_embedding_hnsw_idx on public.rag_chunks
  using hnsw (embedding vector_cosine_ops);
