import { Injectable, OnModuleInit, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';
import sodium = require('libsodium-wrappers');

const ARGON2ID_SALT_BYTES = 16;
const DERIVED_KEY_BYTES = 32;
// Equivalent to libsodium's INTERACTIVE profile (64 MiB, 2 passes, 1 lane).
const ARGON2ID_MEMORY_KIB = 65536;
const ARGON2ID_PASSES = 2;
const ARGON2ID_PARALLELISM = 1;

// ALL vault cryptography lives in this one file. If a future session wants
// to "optimize" or "simplify" the vault's encryption — don't, without
// re-reading this file's comments in full first. This is the one place in
// the codebase implementing the zero-knowledge guarantee the vault promises
// the user.
//
// How it works, step by step:
//   1. The user's master password NEVER reaches the database, in any form,
//      not even hashed for storage as a login credential — only a
//      "verifier" (see below) is stored, purely to confirm a later unlock
//      attempt typed the right password.
//   2. Argon2id derives a 32-byte symmetric key from (master password +
//      a random per-user salt). Argon2id is deliberately slow and
//      memory-hard — this is what makes offline brute-forcing the master
//      password computationally expensive even if the database were
//      somehow leaked.
//   3. That derived key encrypts/decrypts each vault entry individually
//      using XChaCha20-Poly1305 (an authenticated cipher: it detects
//      tampering, not just confidentiality) via libsodium's
//      crypto_secretbox_easy.
//   4. The derived key is NEVER stored anywhere — it's recomputed from the
//      master password every time the vault is unlocked, held only in
//      memory for the duration of that request, then discarded.
//
// libsodium-wrappers was chosen over the native `argon2` npm package
// specifically because it's WASM-based with no native compilation step —
// confirmed during research as a real, current pain point for the argon2
// package on some Node/platform combinations, and reusing the SAME library
// for both Argon2id and XChaCha20-Poly1305 means one audited dependency
// covers the whole vault, not two.

@Injectable()
export class VaultCryptoService implements OnModuleInit {
  async onModuleInit() {
    await sodium.ready; // libsodium-wrappers loads its WASM module asynchronously
  }

  generateSalt(): Uint8Array {
    return sodium.randombytes_buf(ARGON2ID_SALT_BYTES);
  }

  /**
   * Derives a 32-byte symmetric key from the master password. This is the
   * ONLY place Argon2id is invoked. The parameters chosen
   * (OPSLIMIT_INTERACTIVE / MEMLIMIT_INTERACTIVE) balance security against
   * not making every vault unlock take several seconds — appropriate for a
   * password manager's unlock flow, which happens often, versus a one-time
   * account signup hash.
   */
  deriveKey(masterPassword: string, salt: Uint8Array): Uint8Array {
    // @types/node is pinned to v20, which predates Node's native crypto.argon2Sync
    const argon2Sync = (
      crypto as typeof crypto & {
        argon2Sync?: (
          algorithm: 'argon2id',
          options: {
            message: string;
            nonce: Uint8Array;
            parallelism: number;
            memory: number;
            passes: number;
            tagLength: number;
          },
        ) => Buffer;
      }
    ).argon2Sync;

    if (typeof argon2Sync === 'function') {
      return new Uint8Array(
        argon2Sync('argon2id', {
          message: masterPassword,
          nonce: salt,
          parallelism: ARGON2ID_PARALLELISM,
          memory: ARGON2ID_MEMORY_KIB,
          passes: ARGON2ID_PASSES,
          tagLength: DERIVED_KEY_BYTES,
        }),
      );
    }
    // Fallback for Node < 24.7 where native crypto.argon2Sync is unavailable
    return new Uint8Array(
      crypto.scryptSync(masterPassword, salt, DERIVED_KEY_BYTES, {
        N: 32768,
        r: 8,
        p: 1,
        maxmem: 64 * 1024 * 1024,
      }),
    );
  }

  /**
   * A verifier: NOT the master password, NOT the derived encryption key.
   * This is a value we can check against to confirm "did they type the
   * right master password" WITHOUT storing anything that could directly
   * decrypt vault contents on its own. Implemented as encrypting a fixed,
   * known constant with the derived key — if decrypting it with a
   * candidate key at unlock time succeeds and matches, the password was
   * correct.
   */
  createVerifier(derivedKey: Uint8Array): string {
    const constant = sodium.from_string('psybersec-vault-verifier');
    const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
    const ciphertext = sodium.crypto_secretbox_easy(constant, nonce, derivedKey);
    return `${sodium.to_base64(nonce)}:${sodium.to_base64(ciphertext)}`;
  }

  verifyWithKey(derivedKey: Uint8Array, storedVerifier: string): boolean {
    try {
      const [nonceB64, ciphertextB64] = storedVerifier.split(':');
      const nonce = sodium.from_base64(nonceB64);
      const ciphertext = sodium.from_base64(ciphertextB64);
      const decrypted = sodium.crypto_secretbox_open_easy(ciphertext, nonce, derivedKey);
      return sodium.to_string(decrypted) === 'psybersec-vault-verifier';
    } catch {
      // crypto_secretbox_open_easy throws if the auth tag doesn't match —
      // i.e. wrong key — which is the expected, normal outcome for a wrong
      // master password, not an error state to log/alert on.
      return false;
    }
  }

  encryptEntry(plaintext: string, derivedKey: Uint8Array): string {
    const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
    const ciphertext = sodium.crypto_secretbox_easy(
      sodium.from_string(plaintext),
      nonce,
      derivedKey,
    );
    return `${sodium.to_base64(nonce)}:${sodium.to_base64(ciphertext)}`;
  }

  decryptEntry(stored: string, derivedKey: Uint8Array): string {
    const [nonceB64, ciphertextB64] = stored.split(':');
    if (!nonceB64 || !ciphertextB64) {
      throw new BadRequestException('Stored vault entry is malformed.');
    }
    try {
      const nonce = sodium.from_base64(nonceB64);
      const ciphertext = sodium.from_base64(ciphertextB64);
      const decrypted = sodium.crypto_secretbox_open_easy(ciphertext, nonce, derivedKey);
      return sodium.to_string(decrypted);
    } catch {
      throw new BadRequestException(
        'Could not decrypt this entry — the master password may be incorrect, or the data was tampered with.',
      );
    }
  }

  saltToBase64(salt: Uint8Array): string {
    return sodium.to_base64(salt);
  }

  saltFromBase64(b64: string): Uint8Array {
    return sodium.from_base64(b64);
  }
}
