// Run with: npx ts-node scripts/seed-corpus.ts <corpus-name> <path-to-jsonl-file>
//
// Each line of the JSONL file should look like:
//   {"content": "the actual reference text chunk", "sourceLabel": "CWE-89"}
//
// This is deliberately a standalone script, not an HTTP endpoint, because
// seeding is a one-time/occasional admin task, not something end users
// trigger. See README_MODULE_2.md for where to actually source the content
// for each of the three corpora — this script only handles loading whatever
// content you've already gathered into JSONL files.

import { readFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { CorpusSeedService } from '../src/rag/corpus-seed.service';
import type { CorpusName } from '../src/rag/rag.types';

const VALID_CORPORA: CorpusName[] = ['scam_messages', 'code_vulnerabilities', 'job_offers'];

async function main() {
  const [corpusArg, filePath] = process.argv.slice(2);
  if (!corpusArg || !filePath) {
    console.error('Usage: npx ts-node scripts/seed-corpus.ts <corpus-name> <path-to-jsonl-file>');
    process.exit(1);
  }
  if (!VALID_CORPORA.includes(corpusArg as CorpusName)) {
    console.error(`Unknown corpus "${corpusArg}". Valid options: ${VALID_CORPORA.join(', ')}`);
    process.exit(1);
  }

  const geminiApiKey = process.env.SEED_GEMINI_API_KEY;
  if (!geminiApiKey) {
    console.error('Set SEED_GEMINI_API_KEY in your environment before running this script.');
    process.exit(1);
  }

  const lines = readFileSync(filePath, 'utf-8').split('\n').filter((l) => l.trim().length > 0);
  const chunks = lines.map((line) => JSON.parse(line) as { content: string; sourceLabel: string });

  const app = await NestFactory.createApplicationContext(AppModule);
  const seeder = app.get(CorpusSeedService);

  const inserted = await seeder.seedChunks(geminiApiKey, corpusArg as CorpusName, chunks);
  console.log(`Inserted ${inserted} chunks into corpus "${corpusArg}".`);

  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
