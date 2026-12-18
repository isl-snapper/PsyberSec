import { Injectable } from '@nestjs/common';
import { RagPipelineService } from '../rag/rag-pipeline.service';
import { getSharedGeminiApiKey } from '../providers/shared-gemini-key';
import { ScanHistoryService } from './scan-history.service';
import type { RagAnswer } from '../rag/rag.types';

const SYSTEM_PROMPT_INTRO = `You are a code security and correctness reviewer. You will be shown a code
snippet and reference material describing known vulnerability classes (CWE
entries, OWASP Top 10 categories). Perform TWO checks on the submitted code:
1. Security vulnerabilities: Check whether the code matches any known
   vulnerable pattern (e.g. SQL injection, hardcoded secrets, insecure
   deserialization, missing input validation, broken access control) using the
   provided reference material.
2. Syntax & semantic errors: Using your own programming-language knowledge (no
   corpus needed), check for syntax errors (e.g. missing brackets, invalid
   tokens, indentation errors) and semantic/logic errors (e.g. undefined
   variables or imports, type mismatches, wrong function arguments, unreachable
   code, null/undefined dereferences, off-by-one or infinite-loop bugs).

In "explanation", clearly separate any security vulnerabilities from syntax or
semantic errors in plain language a student developer can understand. Include
any detected syntax/semantic issues in "matchedPatterns" (prefixed with
"Syntax error: " or "Semantic error: ") alongside any matched security patterns.
If there are security vulnerabilities, set "riskLevel" to "suspicious" or
"dangerous" accordingly; if there are only syntax/semantic bugs (no security
flaw), set "riskLevel" to "suspicious" and note that it is a code error rather
than a security vulnerability; if the code is both valid and secure, set
"riskLevel" to "safe".`;

@Injectable()
export class CodeVulnService {
  constructor(
    private readonly rag: RagPipelineService,
    private readonly scanHistory: ScanHistoryService,
  ) {}

  async check(
    userId: string,
    content: string,
    modelId: string,
  ): Promise<RagAnswer> {
    const sharedGeminiApiKey = getSharedGeminiApiKey();

    const result = await this.rag.assess({
      corpus: 'code_vulnerabilities',
      input: content,
      systemPromptIntro: SYSTEM_PROMPT_INTRO,
      provider: 'gemini',
      providerApiKey: sharedGeminiApiKey,
      generationModelId: modelId,
      geminiApiKeyForEmbedding: sharedGeminiApiKey,
    });

    await this.scanHistory.record(userId, 'code_vuln', content, result);
    return result;
  }
}
