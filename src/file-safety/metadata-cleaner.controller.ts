import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { MetadataCleanerService } from './metadata-cleaner.service';

@Controller('tools/metadata-cleaner')
export class MetadataCleanerController {
  constructor(private readonly service: MetadataCleanerService) {}

  /** Returns the metadata found, WITHOUT modifying the file — lets the UI show the user what would be removed before they commit to stripping it. */
  @Post('inspect')
  @UseInterceptors(FileInterceptor('file'))
  async inspect(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded.');
    const metadata = await this.service.readMetadata(file.buffer, file.originalname);
    return { fileName: file.originalname, metadata };
  }

  /** Returns the cleaned file itself as a download, metadata stripped. */
  @Post('clean')
  @UseInterceptors(FileInterceptor('file'))
  async clean(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    if (!file) throw new BadRequestException('No file uploaded.');
    const cleaned = await this.service.stripMetadata(file.buffer, file.originalname);
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="cleaned-${file.originalname}"`,
    });
    res.send(cleaned);
  }
}
