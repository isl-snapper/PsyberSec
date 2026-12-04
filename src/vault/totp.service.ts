import { Injectable, BadRequestException } from '@nestjs/common';
// otpauth: RFC 4226 (HOTP) / RFC 6238 (TOTP) compliant, generates the exact
// otpauth:// URI format Google Authenticator / Authy / Microsoft
// Authenticator scan — confirmed during research as the established,
// well-maintained choice over several similar packages.
import * as OTPAuth from 'otpauth';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, and } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { totpSecrets } from '../database/schema';
import { VaultCryptoService } from './vault-crypto.service';

// TOTP secrets are stored encrypted using the SAME vault crypto (derived
// key from the user's vault master password) — a TOTP seed is exactly as
// sensitive as a vault password entry (anyone with it can generate valid
// login codes for that account), so it gets the same zero-knowledge
// protection, not a lesser one.

@Injectable()
export class TotpService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly crypto: VaultCryptoService,
  ) {}

  /** Generates a new TOTP secret and the otpauth:// URI for the user to scan into THEIR OWN separate authenticator app (this is for storing codes for OTHER services inside PsyberSec's vault, not for 2FA on PsyberSec itself — that's handled by Supabase Auth). */
  generateNewSecret(accountLabel: string): { secret: string; uri: string } {
    const totp = new OTPAuth.TOTP({
      issuer: 'PsyberSec',
      label: accountLabel,
      algorithm: 'SHA1', // SHA1 remains the de facto standard most authenticator apps expect, despite being succeeded by SHA256/512 in the RFC — using anything else breaks compatibility with Google Authenticator for the service the user is adding
      digits: 6,
      period: 30,
      secret: new OTPAuth.Secret({ size: 20 }),
    });
    return { secret: totp.secret.base32, uri: totp.toString() };
  }

  async storeSecret(
    userId: string,
    masterPassword: string,
    accountLabel: string,
    base32Secret: string,
  ): Promise<{ id: string }> {
    const derivedKey = await this.deriveKeyForUser(userId, masterPassword);
    const [inserted] = await this.db
      .insert(totpSecrets)
      .values({
        userId,
        accountLabel,
        encryptedSecret: this.crypto.encryptEntry(base32Secret, derivedKey),
      })
      .returning({ id: totpSecrets.id });
    return inserted;
  }

  /** Generates the CURRENT 6-digit code for one stored TOTP entry — this is what the user reads off and types into the other service's login. */
  async getCurrentCode(
    userId: string,
    masterPassword: string,
    entryId: string,
  ): Promise<{ code: string; secondsRemaining: number }> {
    const derivedKey = await this.deriveKeyForUser(userId, masterPassword);
    const rows = await this.db
      .select()
      .from(totpSecrets)
      .where(and(eq(totpSecrets.id, entryId), eq(totpSecrets.userId, userId)));
    const row = rows[0];
    if (!row) throw new BadRequestException('No such TOTP entry.');

    const base32Secret = this.crypto.decryptEntry(row.encryptedSecret, derivedKey);
    const totp = new OTPAuth.TOTP({
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(base32Secret),
    });
    const code = totp.generate();
    const secondsRemaining = 30 - (Math.floor(Date.now() / 1000) % 30);
    return { code, secondsRemaining };
  }

  async listEntries(userId: string): Promise<{ id: string; accountLabel: string }[]> {
    // Labels only — doesn't need the master password, same reasoning as
    // vault entry labels (vault.service.ts): a label like "GitHub" isn't
    // itself sensitive, and showing the list without unlocking is better UX.
    const rows = await this.db
      .select({ id: totpSecrets.id, accountLabel: totpSecrets.accountLabel })
      .from(totpSecrets)
      .where(eq(totpSecrets.userId, userId));
    return rows;
  }

  private async deriveKeyForUser(userId: string, masterPassword: string): Promise<Uint8Array> {
    // Reuses the exact same unlock logic as the password vault — duplicating
    // it here (rather than importing VaultService, which would create a
    // circular-ish dependency between the two features for no real benefit)
    // keeps this file self-contained; both read from the SAME vault_meta
    // row, since there is only ever one master password per user governing
    // both the password vault and TOTP secrets.
    const { vaultMeta } = await import('../database/schema');
    const rows = await this.db.select().from(vaultMeta).where(eq(vaultMeta.userId, userId));
    const meta = rows[0];
    if (!meta) throw new BadRequestException('Vault has not been set up yet.');

    const salt = this.crypto.saltFromBase64(meta.saltBase64);
    const derivedKey = this.crypto.deriveKey(masterPassword, salt);
    if (!this.crypto.verifyWithKey(derivedKey, meta.verifier)) {
      throw new BadRequestException('Incorrect master password.');
    }
    return derivedKey;
  }
}
