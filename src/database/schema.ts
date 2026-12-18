import { pgTable, text, uuid, boolean, timestamp, vector, index } from 'drizzle-orm/pg-core';

// Supabase's own migrations (supabase/migrations/*.sql) are the source of
// truth for the actual database schema. These Drizzle table definitions
// only DESCRIBE those same tables so we can run typed, direct Postgres
// queries through Drizzle.
//
// IMPORTANT: Drizzle queries against these tables do NOT go through row
// level security automatically. Always filter explicitly, or use the
// RowLevelSecurity helper (src/database/row-level-security.ts).
//
// This is the FINAL version of this file — Module 5 is the last module and
// adds the vault/TOTP tables below. Nothing further should be added without
// updating this same file (one schema.ts for the whole project).

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  displayName: text('display_name'),
  plan: text('plan').notNull().default('free'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const scanHistory = pgTable('scan_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  featureType: text('feature_type').notNull(),
  inputSummary: text('input_summary').notNull(),
  riskLevel: text('risk_level').notNull(),
  explanation: text('explanation').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const subscriptions = pgTable('subscriptions', {
  stripeCustomer: text('stripe_customer').primaryKey(),
  userId: uuid('user_id'),
  active: boolean('active').notNull().default(false),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
});

export const providerKeys = pgTable('provider_keys', {
  userId: uuid('user_id').notNull(),
  provider: text('provider').notNull(),
  encryptedKey: text('encrypted_key').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const ragChunks = pgTable(
  'rag_chunks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    corpus: text('corpus').notNull(),
    content: text('content').notNull(),
    sourceLabel: text('source_label').notNull(),
    embedding: vector('embedding', { dimensions: 768 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    corpusIdx: index('rag_chunks_corpus_idx_drizzle').on(table.corpus),
  }),
);

export const wifiObservations = pgTable('wifi_observations', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  ssid: text('ssid').notNull(),
  bssid: text('bssid'),
  security: text('security').notNull(),
  observedAt: timestamp('observed_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userObservedAtIdx: index('wifi_observations_user_observed_at_idx').on(table.userId, table.observedAt),
}));

// Module 5 additions below.

export const vaultMeta = pgTable('vault_meta', {
  userId: uuid('user_id').primaryKey(),
  saltBase64: text('salt_base64').notNull(),
  verifier: text('verifier').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const vaultEntries = pgTable('vault_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  label: text('label').notNull(), // NOT encrypted — see vault.service.ts comment
  encryptedUsername: text('encrypted_username').notNull(),
  encryptedPassword: text('encrypted_password').notNull(),
  encryptedNotes: text('encrypted_notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const totpSecrets = pgTable('totp_secrets', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  accountLabel: text('account_label').notNull(), // NOT encrypted — e.g. "GitHub", shown in the list without unlocking
  encryptedSecret: text('encrypted_secret').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
