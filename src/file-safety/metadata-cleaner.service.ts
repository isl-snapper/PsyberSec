import { Injectable, BadRequestException } from '@nestjs/common';
import { exiftool } from 'exiftool-vendored';
import { writeFile, readFile, unlink, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Strips metadata (EXIF, GPS location, XMP, IPTC, and similar) from images
// and documents before the user shares them. Fully local — the file never
// leaves this server process, and exiftool-vendored runs entirely offline
// (it shells out to a vendored, local copy of ExifTool, not a network call).
//
// Uses temp files rather than operating purely in-memory because
// exiftool-vendored's API is file-path-based (it wraps the real ExifTool
// binary, which reads/writes files on disk) — this is the one place in the
// project that touches the filesystem for user content, so the temp
// directory is created fresh per request and always cleaned up in a
// finally block, even on error.

// Non-removable OS temp-file, ExifTool-internal, and intrinsic codec/format
// properties returned by exiftool.read() even on a completely stripped file.
// Filtering these out ensures `inspect` only reports removable embedded
// metadata (EXIF, GPS, XMP, IPTC, document author/creator, etc.) and never
// leaks server temp paths like `SourceFile` or `Directory`.
const NON_REMOVABLE_EXIFTOOL_KEYS = new Set([
  'SourceFile',
  'Directory',
  'FileName',
  'FileSize',
  'FileModifyDate',
  'FileAccessDate',
  'FileCreateDate',
  'FileInodeChangeDate',
  'FilePermissions',
  'FileType',
  'FileTypeExtension',
  'MIMEType',
  'ExifToolVersion',
  'ImageWidth',
  'ImageHeight',
  'ImageSize',
  'Megapixels',
  'EncodingProcess',
  'BitsPerSample',
  'BitDepth',
  'ColorComponents',
  'ColorType',
  'Compression',
  'Filter',
  'Interlace',
  'YCbCrSubSampling',
  'JFIFVersion',
  'ResolutionUnit',
  'XResolution',
  'YResolution',
  'errors',
  'warnings',
]);

@Injectable()
export class MetadataCleanerService {
  async readMetadata(buffer: Buffer, originalFileName: string): Promise<Record<string, unknown>> {
    const { tempDir, tempFilePath } = await this.writeToTemp(buffer, originalFileName);
    try {
      const tags = (await exiftool.read(tempFilePath)) as unknown as Record<string, unknown>;
      const removable: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(tags)) {
        if (NON_REMOVABLE_EXIFTOOL_KEYS.has(key)) continue;
        if (value === undefined || value === null || value === '') continue;
        if (Array.isArray(value) && value.length === 0) continue;
        removable[key] = value;
      }
      return removable;
    } finally {
      await this.cleanupTemp(tempDir, tempFilePath);
    }
  }

  async stripMetadata(buffer: Buffer, originalFileName: string): Promise<Buffer> {
    const { tempDir, tempFilePath } = await this.writeToTemp(buffer, originalFileName);
    try {
      // "-all=" is ExifTool's own syntax for "remove every metadata tag" —
      // passed through exiftool-vendored's raw argument escape hatch since
      // its typed API is oriented around reading/writing specific tags, not
      // a blanket strip-everything operation.
      await exiftool.write(tempFilePath, {}, ['-all=', '-overwrite_original']);
      const cleaned = await readFile(tempFilePath);
      return cleaned;
    } catch (err) {
      throw new BadRequestException(
        `Could not strip metadata from this file — it may be an unsupported or corrupted format. (${err instanceof Error ? err.message : 'unknown error'})`,
      );
    } finally {
      await this.cleanupTemp(tempDir, tempFilePath);
    }
  }

  private async writeToTemp(
    buffer: Buffer,
    originalFileName: string,
  ): Promise<{ tempDir: string; tempFilePath: string }> {
    const tempDir = await mkdtemp(join(tmpdir(), 'psybersec-metadata-'));
    // Preserve the original extension — ExifTool uses it to decide how to
    // parse the file, so a mismatched/missing extension can cause it to
    // misread the format.
    const safeName = originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const tempFilePath = join(tempDir, safeName);
    await writeFile(tempFilePath, buffer);
    return { tempDir, tempFilePath };
  }

  private async cleanupTemp(tempDir: string, tempFilePath: string): Promise<void> {
    try {
      await unlink(tempFilePath);
      // ExifTool's -overwrite_original sometimes leaves no backup file, but
      // if it or a future flag change does, this removes the temp dir's
      // only expected file; the directory itself (mkdtemp output) is left
      // for the OS's normal tmp cleanup rather than recursively removed
      // here, to avoid accidentally deleting something outside our own
      // temp file if a bug ever changed tempFilePath unexpectedly.
    } catch {
      // Best-effort cleanup — a failed unlink here shouldn't crash the
      // request, since the user's response has already been prepared.
    }
  }
}
