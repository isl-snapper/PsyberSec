import { Module } from '@nestjs/common';
import { RagModule } from '../rag/rag.module';
import { ProvidersModule } from '../providers/providers.module';
import { ScanHistoryService } from './scan-history.service';
import { ScamMessageController } from './scam-message.controller';
import { ScamMessageService } from './scam-message.service';
import { CodeVulnController } from './code-vuln.controller';
import { CodeVulnService } from './code-vuln.service';
import { JobOfferController } from './job-offer.controller';
import { JobOfferService } from './job-offer.service';

@Module({
  imports: [RagModule, ProvidersModule],
  controllers: [ScamMessageController, CodeVulnController, JobOfferController],
  providers: [
    ScanHistoryService,
    ScamMessageService,
    CodeVulnService,
    JobOfferService,
  ],
  exports: [ScanHistoryService],
})
export class DetectorsModule {}
