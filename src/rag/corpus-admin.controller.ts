import { Controller, Get, Param, BadRequestException } from '@nestjs/common';
import { VectorStoreService } from './vector-store.service';
import type { CorpusName } from './rag.types';

const VALID_CORPORA: CorpusName[] = [
  'scam_messages',
  'code_vulnerabilities',
  'job_offers',
  'malware_patterns',
];

function assertValidCorpus(corpus: string): asserts corpus is CorpusName {
  if (!VALID_CORPORA.includes(corpus as CorpusName)) {
    throw new BadRequestException(`Unknown corpus: ${corpus}`);
  }
}

@Controller('rag/corpus')
export class CorpusAdminController {
  constructor(private readonly vectorStore: VectorStoreService) {}

  @Get(':corpus/count')
  async count(@Param('corpus') corpus: string) {
    assertValidCorpus(corpus);
    const count = await this.vectorStore.countChunks(corpus);
    return { corpus, chunkCount: count };
  }
}
