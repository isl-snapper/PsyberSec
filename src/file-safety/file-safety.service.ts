import { Injectable, BadRequestException } from '@nestjs/common';
import { FileHashService } from './file-hash.service';
import { VirusTotalService } from './virustotal.service';
import { StaticAnalysisService } from './static-analysis.service';
import { RagPipelineService } from '../rag/rag-pipeline.service';
import { ProviderKeysService } from '../providers/provider-keys.service';
import { ScanHistoryService } from '../detectors/scan-history.service';
import type { ProviderName } from '../providers/provider.types';
import type { FileSafetyVerdict } from './file-safety.types';

// Orchestrates the full file-safety check. This is the only place these
// three independent signals (hash reputation, static analysis, RAG-based
// pattern explanation) are combined into one verdict.
//
// The file buffer itself NEVER reaches the RAG pipeline or the LLM — only a
// short, structured SUMMARY of what static analysis and VirusTotal found
// does. This matters for two reasons: (1) it keeps the actual file content
// local/private even when an LLM call happens, and (2) sending raw binary
// file content to a text-based LLM API wouldn't be meaningfully useful
// anyway, since the LLM can't "see" binary structure the way this service's
// own static analysis already has.

@Injectable()
export class FileSafetyService {
  constructor(
    private readonly hashing: FileHashService,
    private readonly virusTotal: VirusTotalService,
    private readonly staticAnalysis: StaticAnalysisService,
    private readonly rag: RagPipelineService,
    private readonly providerKeys: ProviderKeysService,
    private readonly scanHistory: ScanHistoryService,
  ) {}

  async checkFile(
    userId: string,
    fileBuffer: Buffer,
    originalFileName: string,
    provider: ProviderName,
    modelId: string,
  ): Promise<FileSafetyVerdict> {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('No file content received.');
    }

    const hashes = this.hashing.computeHashes(fileBuffer);
    const analysis = this.staticAnalysis.analyze(fileBuffer, originalFileName);

    // VirusTotal lookup is OPTIONAL — a user may not have a VT key saved
    // (it's a separate, free-to-obtain key from virustotal.com, distinct
    // from the LLM provider keys). Degrade gracefully if absent.
    const vtApiKey = await this.providerKeys.getKey(userId, 'virustotal' as ProviderName);
    const virusTotalResult = vtApiKey
      ? await this.virusTotal.lookupHash(vtApiKey, hashes.sha256)
      : { found: false as const };

    // Build a compact, structured summary for the RAG/LLM explanation step —
    // never the raw file bytes.
    const summaryForLlm = this.buildAnalysisSummary(originalFileName, analysis, virusTotalResult);

    const providerApiKey = await this.providerKeys.getKey(userId, provider);
    if (!providerApiKey) {
      throw new BadRequestException(`No ${provider} API key saved. Add one in settings first.`);
    }
    const embeddingKey =
      provider === 'gemini' ? providerApiKey : await this.providerKeys.getKey(userId, 'gemini');
    if (!embeddingKey) {
      throw new BadRequestException(
        'A Gemini API key is required for generating embeddings, even when using OpenRouter for the main response. Add one in settings.',
      );
    }

    const ragResult = await this.rag.assess({
      corpus: 'malware_patterns' as any, // see README_MODULE_3.md — requires adding this 4th corpus name to rag.types.ts
      input: summaryForLlm,
      systemPromptIntro: `You are explaining the results of a file safety scan to a non-technical
person. You will be given a structured summary of findings from static
analysis and a hash-reputation check (never the raw file itself), along with
reference material about known malware behavior patterns. Base your assessment
strictly on the concrete static analysis findings and VirusTotal results
reported below — do not speculate that a file is malicious or suspicious just
because it is compressed or has high entropy (images and archives naturally
have entropy near 7.5-8.0 bits/byte).`,
      provider,
      providerApiKey,
      generationModelId: modelId,
      geminiApiKeyForEmbedding: embeddingKey,
    });

    // Final risk level combines the RAG/LLM judgment with hard signals that
    // should never be downgraded by an LLM's uncertainty — a VirusTotal
    // "malicious" verdict from real antivirus engines is stronger ground
    // truth than an LLM's text-based inference, so it can only escalate the
    // risk level, never reduce it below what VT itself found.
    const finalRiskLevel = this.reconcileRiskLevel(ragResult.riskLevel, analysis, virusTotalResult);

    const verdict: FileSafetyVerdict = {
      riskLevel: finalRiskLevel,
      explanation: ragResult.explanation,
      hashes,
      staticAnalysis: analysis,
      virusTotal: virusTotalResult,
      matchedPatterns: ragResult.matchedPatterns,
    };

    await this.scanHistory.record(userId, 'file_safety', `file: ${originalFileName}`, {
      riskLevel: finalRiskLevel,
      explanation: ragResult.explanation,
      matchedPatterns: ragResult.matchedPatterns,
      retrievedSources: ragResult.retrievedSources,
    });

    return verdict;
  }

  private buildAnalysisSummary(
    fileName: string,
    analysis: ReturnType<StaticAnalysisService['analyze']>,
    vt: Awaited<ReturnType<VirusTotalService['lookupHash']>>,
  ): string {
    const lines = [
      `File name: ${fileName}`,
      `Detected type: ${analysis.detectedFileKind}`,
      `Size: ${analysis.fileSizeBytes} bytes`,
      `Entropy: ${analysis.entropy.toFixed(2)} bits/byte`,
      analysis.findings.length
        ? `Static analysis findings:\n${analysis.findings.map((f) => `- [${f.severity}] ${f.label}: ${f.detail}`).join('\n')}`
        : 'Static analysis findings: none.',
    ];
    if (vt.found) {
      lines.push(
        `VirusTotal: ${vt.maliciousCount}/${vt.totalEngines} security engines flagged this file as malicious, ${vt.suspiciousCount} as suspicious.`,
      );
    } else if (vt.rateLimited) {
      lines.push('VirusTotal: lookup skipped (rate limit reached), no data available.');
    } else {
      lines.push('VirusTotal: no record found for this file (may simply be new or rare).');
    }
    return lines.join('\n');
  }

  private reconcileRiskLevel(
    llmRiskLevel: 'safe' | 'suspicious' | 'dangerous',
    analysis: ReturnType<StaticAnalysisService['analyze']>,
    vt: Awaited<ReturnType<VirusTotalService['lookupHash']>>,
  ): 'safe' | 'suspicious' | 'dangerous' {
    if (vt.found && (vt.maliciousCount ?? 0) >= 3) {
      // Multiple real antivirus engines agreeing is strong evidence — never
      // let an LLM's text-based judgment override that downward.
      return 'dangerous';
    }
    if (analysis.findings.some((f) => f.severity === 'dangerous')) {
      return 'dangerous';
    }
    if (vt.found && (vt.maliciousCount ?? 0) >= 1) {
      return llmRiskLevel === 'dangerous' ? 'dangerous' : 'suspicious';
    }
    if (analysis.findings.some((f) => f.severity === 'suspicious')) {
      return llmRiskLevel === 'dangerous' ? 'dangerous' : 'suspicious';
    }
    // No static analysis flags and no VirusTotal detections: do not let LLM
    // intuition alone escalate a clean file to suspicious or dangerous.
    return 'safe';
  }
}
