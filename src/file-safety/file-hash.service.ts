import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { FileHashes } from './file-safety.types';

// Pure hashing — the same sha256() helper from Module 1's hashing.util.ts
// covers SHA-256 alone, but VirusTotal's API accepts SHA-256, SHA-1, or MD5,
// and computing all three from one pass over the buffer is cheap and gives
// the frontend flexibility in what it displays/lets the user copy.

@Injectable()
export class FileHashService {
  computeHashes(buffer: Buffer): FileHashes {
    return {
      sha256: createHash('sha256').update(buffer).digest('hex'),
      sha1: createHash('sha1').update(buffer).digest('hex'),
      md5: createHash('md5').update(buffer).digest('hex'),
    };
  }
}
