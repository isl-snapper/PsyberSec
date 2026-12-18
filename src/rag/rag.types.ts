// Shared types for the RAG pipeline. "Corpus" here means one of the
// detector domains — each is a logical partition of the same vector table,
// distinguished by the `corpus` column (see vector-store.service.ts).
//
// Module 3 adds 'malware_patterns' for the file safety detector's RAG
// explanation step (see src/file-safety/file-safety.service.ts).

export type CorpusName =
  | 'scam_messages'
  | 'code_vulnerabilities'
  | 'job_offers'
  | 'malware_patterns';

export interface RetrievedChunk {
  id: string;
  content: string;
  sourceLabel: string;
  similarity: number;
}

export interface RagAnswer {
  /** Structured verdict the detector controllers return to the frontend. */
  riskLevel: 'safe' | 'suspicious' | 'dangerous';
  explanation: string;
  matchedPatterns: string[];
  retrievedSources: string[];
}
