import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, desc } from 'drizzle-orm';
import { scanHistory } from '../database/schema';
import type { RagAnswer } from '../rag/rag.types';

// Shared by all three detectors (and reusable by Module 3's file/malware
// detector too, since it writes to the same scan_history table from
// Module 1). Centralizing this write means the "never store the full raw
// scanned content" rule (see note below) is enforced in exactly one place.

@Injectable()
export class ScanHistoryService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async record(
    userId: string,
    featureType: 'scam_message' | 'code_vuln' | 'job_offer' | 'file_safety',
    rawInput: string,
    result: RagAnswer,
  ): Promise<void> {
    // Deliberately store only a SHORT, truncated summary of the input, never
    // the full raw content. A scam SMS or a code snippet someone pasted may
    // contain sensitive personal/business details — the history log exists
    // so a user can see "what did I check and when", not to be a second
    // copy of everything they've ever scanned.
    const inputSummary = rawInput.length > 120 ? `${rawInput.slice(0, 120)}…` : rawInput;

    await this.db.insert(scanHistory).values({
      userId,
      featureType,
      inputSummary,
      riskLevel: result.riskLevel,
      explanation: result.explanation,
    });
  }

  async listForUser(userId: string, limit: number = 50) {
    return this.db
      .select()
      .from(scanHistory)
      .where(eq(scanHistory.userId, userId))
      .orderBy(desc(scanHistory.createdAt))
      .limit(limit);
  }
}
