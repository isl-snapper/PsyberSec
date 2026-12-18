import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '@nestjs/authentication';
import type { SupabaseUser } from '../supabase/supabase-auth.strategy';
import { RateLimit } from '../common/rate-limit.guard';
import { FileSafetyService } from './file-safety.service';

// File upload uses multipart/form-data (standard for file uploads), NOT
// JSON — this is the one controller in the project so far that doesn't use
// a class-validator DTO for its main payload, since the file itself isn't
// JSON-representable. modelId arrives as a regular form field and is
// validated by hand below.

@Controller('detectors/file-safety')
export class FileSafetyController {
  constructor(private readonly service: FileSafetyService) {}

  @Post('check')
  @UseGuards(RateLimit({ windowMs: 60_000, maxRequests: 10 })) // lower limit than text detectors — file scans are heavier (VT lookup + static analysis + LLM call)
  @UseInterceptors(FileInterceptor('file'))
  async check(
    @UploadedFile() file: Express.Multer.File,
    @Body('modelId') modelId: string,
    @CurrentUser() user: SupabaseUser,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded. Send it as multipart/form-data under the "file" field.');
    }
    if (!modelId) {
      throw new BadRequestException('modelId is required.');
    }

    return this.service.checkFile(
      user.id,
      file.buffer,
      file.originalname,
      modelId,
    );
  }
}
