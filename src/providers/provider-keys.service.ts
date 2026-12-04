import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, and } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { providerKeys } from '../database/schema';
import type { ProviderName } from './provider.types';

// Handles storing the user's own Gemini/OpenRouter API keys.
//
// DESIGN DECISION, worth reading before changing this file: these are the
// USER's personal API keys to THEIR OWN Gemini/OpenRouter accounts — this is
// explicitly different from the local-only principle that governs scanned
// content (see GUARD_PROJECT_SPEC.md). The key itself has to leave the
// user's single session at least as far as this server, because the server
// is what calls the Gemini/OpenRouter API on their behalf. What we control
// is how it's stored at rest: AES-256-GCM encrypted using a key derived from
// VAULT_MASTER_KEY_SALT (see .env.example from Module 1), never plaintext in
// the database.
//
// This reuses the SAME encryption approach Module 5's password vault will
// use — intentionally, so there is exactly one "how do we encrypt something
// sensitive at rest" pattern in this codebase, not two.

const ALGORITHM = 'aes-256-gcm';

function deriveKey(): Buffer {
  const salt = process.env.VAULT_MASTER_KEY_SALT;
  if (!salt) {
    throw new Error('VAULT_MASTER_KEY_SALT is not set — required to encrypt stored API keys.');
  }
  // scryptSync here is deliberately synchronous: this derivation happens
  // once per encrypt/decrypt call on a short-lived server process, not in a
  // hot request path shared across many concurrent users, so the blocking
  // cost is acceptable. If this ever needs to scale to many concurrent
  // requests, switch to the async scrypt from src/common/hashing.util.ts.
  return scryptSync(salt, 'provider-key-encryption', 32);
}

function encrypt(plaintext: string): string {
  const key = deriveKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Store iv + authTag + ciphertext together, colon-separated, all hex.
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decrypt(stored: string): string {
  const [ivHex, authTagHex, dataHex] = stored.split(':');
  if (!ivHex || !authTagHex || !dataHex) {
    throw new Error('Stored provider key is malformed.');
  }
  const key = deriveKey();
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

@Injectable()
export class ProviderKeysService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async saveKey(userId: string, provider: ProviderName, apiKey: string): Promise<void> {
    if (!apiKey || apiKey.trim().length < 8) {
      throw new BadRequestException('That does not look like a valid API key.');
    }
    const encrypted = encrypt(apiKey.trim());

    await this.db
      .insert(providerKeys)
      .values({ userId, provider, encryptedKey: encrypted })
      .onConflictDoUpdate({
        target: [providerKeys.userId, providerKeys.provider],
        set: { encryptedKey: encrypted },
      });
  }

  async getKey(userId: string, provider: ProviderName): Promise<string | null> {
    const rows = await this.db
      .select()
      .from(providerKeys)
      .where(and(eq(providerKeys.userId, userId), eq(providerKeys.provider, provider)));
    if (rows.length === 0) return null;
    return decrypt(rows[0].encryptedKey);
  }

  async deleteKey(userId: string, provider: ProviderName): Promise<void> {
    await this.db
      .delete(providerKeys)
      .where(and(eq(providerKeys.userId, userId), eq(providerKeys.provider, provider)));
  }

  /** For the settings UI: confirms a key exists without ever returning the key itself. */
  async hasKey(userId: string, provider: ProviderName): Promise<boolean> {
    const rows = await this.db
      .select({ userId: providerKeys.userId })
      .from(providerKeys)
      .where(and(eq(providerKeys.userId, userId), eq(providerKeys.provider, provider)));
    return rows.length > 0;
  }
}
