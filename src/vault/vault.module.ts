import { Module } from '@nestjs/common';
import { VaultCryptoService } from './vault-crypto.service';
import { VaultService } from './vault.service';
import { VaultController } from './vault.controller';
import { TotpService } from './totp.service';
import { TotpController } from './totp.controller';

// The password vault NEVER stores a plaintext password or the user's master
// password itself — only a verifier hash of the master password (so we can
// confirm it's correct at unlock time) and, separately, each vault entry
// encrypted with a key DERIVED from that master password. If the master
// password is forgotten, the vault is permanently unrecoverable by design —
// that's the entire point of "zero-knowledge": even PsyberSec's own
// database admin access cannot decrypt a user's vault contents.
//
// Crypto choice, confirmed during research for this module: Argon2id (key
// derivation from the master password) + XChaCha20-Poly1305 (authenticated
// encryption of each entry), both via libsodium — this is the same pattern
// real open-source zero-knowledge password managers use, and is a more
// specific, more correct choice than a generic "AES-256 or ChaCha20"
// instruction, since AES/ChaCha20 alone are fast ciphers not meant to
// derive keys directly from a human-chosen password; Argon2id exists
// specifically to make that derivation slow and memory-hard against
// brute-force. See vault-crypto.service.ts for the full implementation
// and why libsodium-wrappers (WASM-based) was chosen over the native
// argon2 npm package (which has had native-binding build friction on some
// newer Node versions, confirmed during research).

@Module({
  controllers: [VaultController, TotpController],
  providers: [VaultCryptoService, VaultService, TotpService],
})
export class VaultModule {}
