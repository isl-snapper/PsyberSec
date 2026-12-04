import { Injectable } from '@nestjs/common';
import type { StaticAnalysisReport, StaticAnalysisFinding } from './file-safety.types';

// Pure static/header analysis — reads bytes, computes math on them, looks
// for known byte-pattern signatures. NEVER parses the file in a way that
// could execute embedded content (e.g. this does NOT use a real PE/Office
// parsing library that resolves imports or runs macros — it looks at raw
// structure only).
//
// Detection techniques used here, and why each is safe to do without
// execution (confirmed during research for this module):
//   - Magic-byte / file-signature checks: the first few bytes of a file
//     identify its real type regardless of its extension (e.g. "MZ" for a
//     Windows PE executable). A mismatch between claimed extension and
//     actual signature is itself a red flag (a ".pdf" that's secretly a
//     ".exe", for instance).
//   - Shannon entropy: a well-known, purely mathematical measure of
//     randomness in the byte stream. Legitimate code/text has moderate,
//     structured entropy; packed, encrypted, or obfuscated payloads tend
//     toward much higher entropy (close to 8 bits/byte, the theoretical
//     max). This is a heuristic, not proof — compressed legitimate files
//     (zip, jpg) are also high-entropy, which is why this is one signal
//     among several, not a standalone verdict.
//   - OOXML/ZIP internal listing: .docx/.xlsx/.pptx files ARE zip archives
//     under the hood. Reading the zip's internal file list (without
//     extracting/running anything) and checking for vbaProject.bin reveals
//     whether the document is macro-enabled, which is exactly how the
//     macro-enabled variants (.docm/.xlsm/.pptm) differ structurally from
//     their non-macro counterparts.

const KNOWN_SIGNATURES: { bytes: number[]; kind: string }[] = [
  { bytes: [0x4d, 0x5a], kind: 'Windows PE executable (EXE/DLL)' },
  { bytes: [0x7f, 0x45, 0x4c, 0x46], kind: 'Linux ELF executable' },
  { bytes: [0x25, 0x50, 0x44, 0x46], kind: 'PDF document' },
  { bytes: [0x50, 0x4b, 0x03, 0x04], kind: 'ZIP-based archive (could be .zip, .docx, .xlsx, .jar, etc.)' },
  { bytes: [0xd0, 0xcf, 0x11, 0xe0], kind: 'Legacy MS Office document (OLE2 format)' },
  { bytes: [0xff, 0xd8, 0xff], kind: 'JPEG image' },
  { bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], kind: 'PNG image' },
  { bytes: [0x47, 0x49, 0x46, 0x38], kind: 'GIF image' },
  { bytes: [0x42, 0x4d], kind: 'BMP image' },
  { bytes: [0x1f, 0x8b], kind: 'GZIP compressed archive' },
  { bytes: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], kind: '7-Zip archive' },
  { bytes: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07], kind: 'RAR archive' },
];

function detectSignature(buffer: Buffer): string {
  // WebP uses a RIFF container: "RIFF" at 0..3 and "WEBP" at 8..11
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'WebP image';
  }
  for (const sig of KNOWN_SIGNATURES) {
    if (buffer.length >= sig.bytes.length) {
      const matches = sig.bytes.every((b, i) => buffer[i] === b);
      if (matches) return sig.kind;
    }
  }
  return 'unknown / no recognized signature';
}

function calculateShannonEntropy(buffer: Buffer): number {
  const frequency = new Array(256).fill(0);
  for (const byte of buffer) frequency[byte]++;

  let entropy = 0;
  const len = buffer.length;
  for (const count of frequency) {
    if (count === 0) continue;
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/**
 * Checks ONLY the zip central directory's file names for vbaProject.bin —
 * does not extract or read the content of any entry. This is enough to
 * detect "this OOXML document contains a macro project" without ever
 * touching the macro code itself.
 */
function containsMacroProjectMarker(buffer: Buffer): boolean {
  // vbaProject.bin as a literal ASCII byte sequence; searching the raw
  // buffer for this is a conservative, false-positive-prone-but-safe check
  // (it will also match if the string appears incidentally elsewhere, which
  // is acceptable here since a false positive just means "flagged for a
  // closer look", not an automatic block).
  const marker = Buffer.from('vbaProject.bin', 'ascii');
  return buffer.includes(marker);
}

@Injectable()
export class StaticAnalysisService {
  analyze(buffer: Buffer, originalFileName: string): StaticAnalysisReport {
    const findings: StaticAnalysisFinding[] = [];
    const detectedFileKind = detectSignature(buffer);
    const entropy = calculateShannonEntropy(buffer);

    // Extension/signature mismatch check.
    const extension = originalFileName.split('.').pop()?.toLowerCase() ?? '';
    const claimsToBeExecutableExtension = ['exe', 'dll', 'scr', 'bat', 'cmd'].includes(extension);
    const claimsToBeDocumentExtension = ['pdf', 'docx', 'xlsx', 'pptx', 'doc', 'xls', 'ppt'].includes(
      extension,
    );

    if (detectedFileKind.includes('PE executable') && claimsToBeDocumentExtension) {
      findings.push({
        severity: 'dangerous',
        label: 'Disguised executable',
        detail: `This file has the extension ".${extension}" but its actual content is a Windows executable. This is a common way to trick someone into running malware.`,
      });
    }

    if (!claimsToBeExecutableExtension && detectedFileKind.includes('executable')) {
      findings.push({
        severity: 'suspicious',
        label: 'Unexpected executable content',
        detail: `This file's extension doesn't suggest a program, but its content signature matches an executable format (${detectedFileKind}).`,
      });
    }

    // Entropy check — only meaningful for formats not expected to be
    // compressed already (a .zip or .jpg being high-entropy is normal).
    const isExpectedToBeCompressed =
      detectedFileKind.includes('ZIP-based') ||
      detectedFileKind.includes('image') ||
      detectedFileKind.includes('archive') ||
      ['jpg', 'jpeg', 'png', 'gif', 'webp', 'zip', 'gz', '7z', 'rar', 'mp4', 'mp3'].includes(extension);
    if (entropy > 7.5 && !isExpectedToBeCompressed) {
      findings.push({
        severity: 'suspicious',
        label: 'High entropy content',
        detail:
          'This file\'s data looks highly randomized, which can indicate packed or encrypted content often used to hide malware from simple scanners. This is a heuristic signal, not proof on its own.',
      });
    }

    // Macro detection for OOXML-based Office documents.
    if (detectedFileKind.includes('ZIP-based') && containsMacroProjectMarker(buffer)) {
      findings.push({
        severity: 'suspicious',
        label: 'Macro-enabled document',
        detail:
          'This document contains an embedded macro (VBA) project. Macros can run code automatically when the document is opened, and are a very common way malware spreads through email attachments. Only enable macros if you trust the sender and the content.',
      });
    }

    return { detectedFileKind, fileSizeBytes: buffer.length, entropy, findings };
  }
}
