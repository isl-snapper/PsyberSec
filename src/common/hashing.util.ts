import { createHash, randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

// Shared across the app: Module 4 (file hashing) uses sha256File-style
// hashing for file fingerprints; Module 5 (password vault) uses the
// password hashing helpers for the vault's own master-password check.
// Keeping both in one util file means there's exactly one hashing
// implementation to review for correctness, not several slightly-different
// ones scattered across modules.

/** SHA-256 of a buffer — used for file fingerprint / known-malware-hash checks. Not for passwords. */
export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

const SCRYPT_KEY_LENGTH = 64;

/**
 * Hashes a password/passphrase for storage. Uses scrypt (built into Node,
 * no extra dependency, and — unlike MD5/SHA256 — deliberately slow, which is
 * what you want for anything a human types in and an attacker might try to
 * brute-force offline). Never use sha256() above for this purpose.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = (await scrypt(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
  return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derivedKey = (await scrypt(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
  const keyBuffer = Buffer.from(key, 'hex');
  // Lengths can differ if storedHash is malformed/tampered; guard before
  // timingSafeEqual, which throws on mismatched buffer lengths.
  if (keyBuffer.length !== derivedKey.length) return false;
  return require('node:crypto').timingSafeEqual(keyBuffer, derivedKey);
}
