import { apiRequest } from "@/lib/api-client";

export interface VaultStatus {
  isSetUp: boolean;
}

export interface VaultEntry {
  id: string;
  label: string;
  username?: string;
  password?: string;
  notes?: string;
}

export interface TotpEntrySummary {
  id: string;
  accountLabel: string;
}

export interface TotpGenerateResult {
  secret: string;
  uri: string;
}

export interface TotpCodeResult {
  code: string;
  secondsRemaining?: number;
}

export interface NewEntryInput {
  masterPassword: string;
  label: string;
  username: string;
  password: string;
  notes?: string;
}

function toStr(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// The backend contract for an entry's exact field set (and the add-entry
// response shape) isn't fully specified in the project spec. Parsing stays
// tolerant and local to this module so the UI only ever sees a known shape.
function normalizeEntry(raw: unknown): VaultEntry {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: toStr(r.id ?? r._id ?? r.entryId, newId()),
    label: toStr(r.label, "Untitled entry"),
    username: typeof r.username === "string" ? r.username : undefined,
    password: typeof r.password === "string" ? r.password : undefined,
    notes: typeof r.notes === "string" ? r.notes : undefined,
  };
}

async function safeErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.clone().json();
    if (typeof data?.message === "string") return data.message;
    if (typeof data?.error === "string") return data.error;
  } catch {
    /* response wasn't JSON, or had no message field */
  }
  return fallback;
}

export async function getVaultStatus(): Promise<VaultStatus> {
  const res = await apiRequest("/vault/status");
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not reach the vault."));
  const data = await res.json().catch(() => ({}));
  return { isSetUp: Boolean(data?.isSetUp) };
}

export async function setupVault(masterPassword: string): Promise<void> {
  const res = await apiRequest("/vault/setup", {
    method: "POST",
    body: JSON.stringify({ masterPassword }),
  });
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Vault setup failed."));
}

export async function unlockVault(masterPassword: string): Promise<VaultEntry[]> {
  const res = await apiRequest("/vault/unlock", {
    method: "POST",
    body: JSON.stringify({ masterPassword }),
  });
  if (!res.ok) {
    const fallback = res.status === 401 ? "Incorrect master password." : "Could not unlock the vault.";
    throw new Error(await safeErrorMessage(res, fallback));
  }
  const data = await res.json().catch(() => ({}));
  const list = Array.isArray(data?.entries) ? data.entries : [];
  return list.map(normalizeEntry);
}

export async function addVaultEntry(input: NewEntryInput): Promise<VaultEntry> {
  const res = await apiRequest("/vault/entries", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not save the entry."));
  const data = await res.json().catch(() => ({}));
  // Response field names for a created entry aren't guaranteed by the spec,
  // so fall back to what we just sent if the backend doesn't echo it back.
  return normalizeEntry({
    id: data?.id ?? data?.entry?.id,
    label: data?.label ?? input.label,
    username: data?.username ?? input.username,
    password: data?.password ?? input.password,
    notes: data?.notes ?? input.notes,
  });
}

export async function deleteVaultEntry(id: string): Promise<void> {
  const res = await apiRequest(`/vault/entries/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not delete the entry."));
}

export async function listTotpEntries(): Promise<TotpEntrySummary[]> {
  const res = await apiRequest("/vault/totp/entries");
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not load authenticator entries."));
  const data = await res.json().catch(() => ([]));
  const list = Array.isArray(data) ? data : Array.isArray(data?.entries) ? data.entries : [];
  return list.map((r: Record<string, unknown>) => ({
    id: toStr(r.id, newId()),
    accountLabel: toStr(r.accountLabel, "Unnamed account"),
  }));
}

export async function generateTotpSeed(accountLabel: string): Promise<TotpGenerateResult> {
  const res = await apiRequest("/vault/totp/generate", {
    method: "POST",
    body: JSON.stringify({ accountLabel }),
  });
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not generate a new seed."));
  const data = await res.json().catch(() => ({}));
  return { secret: toStr(data?.secret), uri: toStr(data?.uri) };
}

export async function saveTotpEntry(masterPassword: string, accountLabel: string, secret: string): Promise<string> {
  const res = await apiRequest("/vault/totp/entries", {
    method: "POST",
    body: JSON.stringify({ masterPassword, accountLabel, secret }),
  });
  if (!res.ok) throw new Error(await safeErrorMessage(res, "Could not store the authenticator entry."));
  const data = await res.json().catch(() => ({}));
  return toStr(data?.id ?? data?.entryId, newId());
}

export async function getTotpCode(id: string, masterPassword: string): Promise<TotpCodeResult> {
  const res = await apiRequest(`/vault/totp/entries/${encodeURIComponent(id)}/code`, {
    method: "POST",
    body: JSON.stringify({ masterPassword }),
  });
  if (!res.ok) {
    const fallback = res.status === 401 ? "Incorrect master password." : "Could not generate a code.";
    throw new Error(await safeErrorMessage(res, fallback));
  }
  const data = await res.json().catch(() => ({}));
  return {
    code: toStr(data?.code),
    secondsRemaining: typeof data?.secondsRemaining === "number" ? data.secondsRemaining : undefined,
  };
}
