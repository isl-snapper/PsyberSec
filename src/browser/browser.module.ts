import { Module } from '@nestjs/common';
import { BrowserController } from './browser.controller';
import { BrowserProxyService } from './browser.service';
import { SiteInspectorController } from './site-inspector.controller';
import { SiteInspectorService } from './site-inspector.service';

@Module({
  controllers: [BrowserController, SiteInspectorController],
  providers: [BrowserProxyService, SiteInspectorService],
})
export class BrowserModule {}
