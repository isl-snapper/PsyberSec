import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { ProvidersModule } from '../providers/providers.module';
import { RagModule } from '../rag/rag.module';
import { DetectorsModule } from '../detectors/detectors.module';
import { FileHashService } from './file-hash.service';
import { VirusTotalService } from './virustotal.service';
import { StaticAnalysisService } from './static-analysis.service';
import { FileSafetyService } from './file-safety.service';
import { FileSafetyController } from './file-safety.controller';
import { MetadataCleanerService } from './metadata-cleaner.service';
import { MetadataCleanerController } from './metadata-cleaner.controller';

// This module NEVER executes, opens, or interprets a file as anything other
// than bytes to hash/parse/strip. Every service here operates on a Buffer in
// memory or a short-lived temp file it controls, and nothing in this module
// calls child_process, eval, require() on uploaded content, or any API that
// would run the file. If a future change to this module is tempted to "just
// run it in a sandbox to see what happens" — don't. See
// GUARD_PROJECT_SPEC.md: static/metadata analysis only, by design, because
// that's what keeps this feature safe to demo and genuinely local-first.

@Module({
  imports: [
    ProvidersModule,
    RagModule,
    DetectorsModule, // for ScanHistoryService reuse
    MulterModule.register({
      limits: { fileSize: 32 * 1024 * 1024 }, // 32 MB — matches VirusTotal's free-tier upload cap, though we never upload full files, only hashes (see virustotal.service.ts)
    }),
  ],
  controllers: [FileSafetyController, MetadataCleanerController],
  providers: [
    FileHashService,
    VirusTotalService,
    StaticAnalysisService,
    FileSafetyService,
    MetadataCleanerService,
  ],
})
export class FileSafetyModule {}
