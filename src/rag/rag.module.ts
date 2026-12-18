import { Module } from '@nestjs/common';
import { ProvidersModule } from '../providers/providers.module';
import { EmbeddingService } from './embedding.service';
import { VectorStoreService } from './vector-store.service';
import { RagPipelineService } from './rag-pipeline.service';
import { CorpusSeedService } from './corpus-seed.service';
import { CorpusAdminController } from './corpus-admin.controller';

// The ONE shared RAG pipeline used by all three text detectors below
// (scam message, code vulnerability, job offer). Each detector has its own
// CORPUS (different source documents, different vector-DB namespace) but
// reuses the same embedding + retrieval + prompt-assembly logic — this is
// the "one RAG system, three domains" design discussed when planning this
// project, rather than three separate half-built RAG implementations.

@Module({
  imports: [ProvidersModule],
  controllers: [CorpusAdminController],
  providers: [
    EmbeddingService,
    VectorStoreService,
    RagPipelineService,
    CorpusSeedService,
  ],
  exports: [RagPipelineService, CorpusSeedService],
})
export class RagModule {}
