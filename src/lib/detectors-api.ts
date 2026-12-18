import { apiFetch } from './api-client';
import type { RiskLevel } from './theme';

export interface ModelInfo {
  id: string;
  displayName: string;
  recommended: boolean;
  recommendationReason?: string;
  costTier: 'free' | 'paid' | 'unknown';
  supportsStructuredOutput?: boolean;
}

export interface DetectorResult {
  riskLevel: RiskLevel;
  explanation: string;
  matchedPatterns: string[];
  retrievedSources: string[];
}

// One shared client function for all three detectors — mirrors the
// backend's own shared RagPipelineService pattern (one pipeline, three
// domains). Each page passes its own endpoint path.

export async function runDetector(
  endpoint: 'scam-message' | 'code-vuln' | 'job-offer',
  content: string,
  modelId: string,
): Promise<DetectorResult> {
  return apiFetch<DetectorResult>(`/detectors/${endpoint}/check`, {
    method: 'POST',
    body: JSON.stringify({ content, modelId }),
  });
}

export async function listModels(): Promise<ModelInfo[]> {
  const res = await apiFetch<{ models: ModelInfo[] }>('/providers/gemini/models');
  return res.models;
}
