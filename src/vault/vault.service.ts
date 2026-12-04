import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, and } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { vaultMeta, vaultEntries } from '../database/schema';
import { VaultCryptoService } from './vault-crypto.service';

// Orchestrates vault setup/unlock/entry operations. The DERIVED KEY only
// ever exists as a local variable within a single request's execution —
// never cached, never returned to the client, never logged. Each operation
// that needs to read/write an entry re-derives the key from the master
// password passed in that same request (Argon2id is fast enough for this
// at interactive-use parameters, by design — see vault-crypto.service.ts).

export interface VaultEntryInput {
  label: string; // e.g. "Gmail", "Bank login" — NOT encrypted, shown in the entry list
  username: string;
  password: string;
  notes?: string;
}

export interface VaultEntryOutput extends VaultEntryInput {
  id: string;
}

@Injectable()
export class VaultService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly crypto: VaultCryptoService,
  ) {}

  async isSetUp(userId: string): Promise<boolean> {
    const rows = await this.db.select().from(vaultMeta).where(eq(vaultMeta.userId, userId));
    return rows.length > 0;
  }

  async setUp(userId: string, masterPassword: string): Promise<void> {
    if (await this.isSetUp(userId)) {
      throw new BadRequestException('Vault is already set up for this account.');
    }
    if (masterPassword.length < 12) {
      throw new BadRequestException(
        'Master password must be at least 12 characters — this single password protects every entry in the vault.',
      );
    }
    const salt = this.crypto.generateSalt();
    const derivedKey = this.crypto.deriveKey(masterPassword, salt);
    const verifier = this.crypto.createVerifier(derivedKey);

    await this.db.insert(vaultMeta).values({
      userId,
      saltBase64: this.crypto.saltToBase64(salt),
      verifier,
    });
  }

  /** Confirms the master password is correct; returns the derived key for use within THIS request only. */
  private async unlock(userId: string, masterPassword: string): Promise<Uint8Array> {
    const rows = await this.db.select().from(vaultMeta).where(eq(vaultMeta.userId, userId));
    const meta = rows[0];
    if (!meta) {
      throw new BadRequestException('Vault has not been set up yet.');
    }
    const salt = this.crypto.saltFromBase64(meta.saltBase64);
    const derivedKey = this.crypto.deriveKey(masterPassword, salt);

    if (!this.crypto.verifyWithKey(derivedKey, meta.verifier)) {
      throw new UnauthorizedException('Incorrect master password.');
    }
    return derivedKey;
  }

  async listEntries(userId: string, masterPassword: string): Promise<VaultEntryOutput[]> {
    const derivedKey = await this.unlock(userId, masterPassword);
    const rows = await this.db.select().from(vaultEntries).where(eq(vaultEntries.userId, userId));

    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      username: this.crypto.decryptEntry(row.encryptedUsername, derivedKey),
      password: this.crypto.decryptEntry(row.encryptedPassword, derivedKey),
      notes: row.encryptedNotes ? this.crypto.decryptEntry(row.encryptedNotes, derivedKey) : undefined,
    }));
  }

  async addEntry(
    userId: string,
    masterPassword: string,
    entry: VaultEntryInput,
  ): Promise<{ id: string }> {
    const derivedKey = await this.unlock(userId, masterPassword);

    const [inserted] = await this.db
      .insert(vaultEntries)
      .values({
        userId,
        label: entry.label, // deliberately NOT encrypted — needed to show an entry list without unlocking each entry individually; never sensitive on its own (e.g. "Gmail", "Bank")
        encryptedUsername: this.crypto.encryptEntry(entry.username, derivedKey),
        encryptedPassword: this.crypto.encryptEntry(entry.password, derivedKey),
        encryptedNotes: entry.notes ? this.crypto.encryptEntry(entry.notes, derivedKey) : null,
      })
      .returning({ id: vaultEntries.id });

    return inserted;
  }

  async deleteEntry(userId: string, entryId: string): Promise<void> {
    // No master password needed to DELETE (you don't need to read a secret
    // to decide to remove it) — only to read or create one.
    await this.db
      .delete(vaultEntries)
      .where(and(eq(vaultEntries.id, entryId), eq(vaultEntries.userId, userId)));
  }
}
