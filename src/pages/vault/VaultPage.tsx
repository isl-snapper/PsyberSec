import { useEffect, useRef, useState } from "react";
import {
  Lock,
  Unlock,
  ShieldCheck,
  KeyRound,
  Fingerprint,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  Plus,
  X,
  AlertTriangle,
  LoaderCircle,
  ShieldAlert,
  RadioTower,
  Check,
} from "lucide-react";
import { PageSweep } from "@/components/primitives/PageSweep";
import { GlassCard } from "@/components/primitives/GlassCard";
import { Badge } from "@/components/primitives/Badge";
import { EmptyState } from "@/components/primitives/EmptyState";
import { Skeleton } from "@/components/primitives/Skeleton";
import { isHostedDeployment } from "@/lib/deployment";
import {
  addVaultEntry,
  deleteVaultEntry,
  generateTotpSeed,
  getTotpCode,
  getVaultStatus,
  listTotpEntries,
  saveTotpEntry,
  setupVault,
  unlockVault,
  type TotpEntrySummary,
  type VaultEntry,
} from "@/lib/vault-api";

const MIN_MASTER_LEN = 12;

type VaultPhase = "checking" | "needs-setup" | "locked" | "unlocked";

export default function VaultPage() {
  const [phase, setPhase] = useState<VaultPhase>("checking");
  const [statusError, setStatusError] = useState<string | null>(null);

  // Master password lives ONLY in memory, for exactly as long as the vault
  // is unlocked. It is never written to storage, never logged, and is wiped
  // on lock and on unmount.
  const [masterPassword, setMasterPassword] = useState("");
  const [entries, setEntries] = useState<VaultEntry[]>([]);

  const masterRef = useRef(masterPassword);
  masterRef.current = masterPassword;

  useEffect(() => {
    let cancelled = false;
    getVaultStatus()
      .then((s) => {
        if (cancelled) return;
        setPhase(s.isSetUp ? "locked" : "needs-setup");
      })
      .catch((e) => {
        if (cancelled) return;
        setStatusError(e instanceof Error ? e.message : "Could not reach the vault.");
        setPhase("locked");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Defense in depth: on unmount, scrub whatever sensitive memory we were
  // holding, even though React will drop the component state anyway.
  useEffect(() => {
    return () => {
      masterRef.current = "";
      setMasterPassword("");
      setEntries([]);
    };
  }, []);

  function handleLock() {
    setMasterPassword("");
    setEntries([]);
    setPhase("locked");
  }

  return (
    <div className="psv-vault relative min-h-screen text-slate-100">
      <PageSweep />
      <style>{VAULT_STYLES}</style>
      <div className="psv-scanlines pointer-events-none fixed inset-0 z-10" />

      <div className="relative z-20 mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <VaultHero unlocked={phase === "unlocked"} onLock={handleLock} />

        {isHostedDeployment && (
          <aside className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm leading-relaxed text-amber-100">
            <p className="font-semibold">Hosted vault privacy notice</p>
            <p className="mt-1">
              Your master password and vault entries are processed by the Railway backend for encryption
              and decryption. Run the frontend and backend on localhost to keep that processing on your
              own machine. Both modes use server-side encryption, so avoid storing real credentials in the demo.
            </p>
            <a className="mt-2 inline-block underline" href="https://github.com/isl-snapper/PsyberSec/blob/main/SETUP.md">
              View local setup instructions
            </a>
          </aside>
        )}

        {phase === "checking" && (
          <div className="mt-10 space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        )}

        {phase === "needs-setup" && (
          <SetupPanel
            onSetUp={async (pw) => {
              await setupVault(pw);
              setPhase("locked");
            }}
          />
        )}

        {phase === "locked" && (
          <UnlockPanel
            error={statusError}
            onUnlock={async (pw) => {
              const list = await unlockVault(pw);
              setMasterPassword(pw);
              setEntries(list);
              setPhase("unlocked");
            }}
          />
        )}

        {phase === "unlocked" && (
          <UnlockedVault
            masterPassword={masterPassword}
            entries={entries}
            setEntries={setEntries}
          />
        )}
      </div>
    </div>
  );
}

function VaultHero({ unlocked, onLock }: { unlocked: boolean; onLock: () => void }) {
  return (
    <header className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="psv-eyebrow mb-3 inline-flex items-center gap-2 text-[11px] tracking-[0.35em] text-cyan-300/70">
          <Fingerprint size={14} className="text-violet-400" />
          ENCRYPTED VAULT
        </div>
        <h1 className="psv-glitch-title text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl">
          <span data-text="PASSWORD VAULT">PASSWORD VAULT</span>
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
          Entries are encrypted in the database. Your backend processes the master password and
          decrypts entries when you unlock the vault.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <CipherLockIllustration unlocked={unlocked} />
        {unlocked && (
          <button
            onClick={onLock}
            className="group inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 transition hover:border-rose-400/60 hover:bg-rose-500/20"
          >
            <Lock size={16} className="transition group-hover:scale-110" />
            Lock Vault
          </button>
        )}
      </div>
    </header>
  );
}

function CipherLockIllustration({ unlocked }: { unlocked: boolean }) {
  return (
    <div className="psv-lock-orb relative hidden h-24 w-24 shrink-0 items-center justify-center sm:flex">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="psvRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="55%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
        </defs>
        <circle
          cx="50" cy="50" r="42"
          fill="none" stroke="url(#psvRing)" strokeWidth="1.4"
          strokeDasharray="4 7" opacity="0.55"
          className="psv-orbit-ring"
        />
        <circle
          cx="50" cy="50" r="30"
          fill="none" stroke="url(#psvRing)" strokeWidth="1"
          strokeDasharray="2 5" opacity="0.35"
          className="psv-orbit-ring-rev"
        />
      </svg>
      <div
        className={`psv-lock-core relative flex h-12 w-12 items-center justify-center rounded-xl border backdrop-blur-sm transition-colors duration-700 ${
          unlocked
            ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
            : "border-violet-400/40 bg-violet-500/10 text-violet-300"
        }`}
      >
        {unlocked ? <Unlock size={20} /> : <Lock size={20} />}
      </div>
    </div>
  );
}

function SetupPanel({ onSetUp }: { onSetUp: (pw: string) => Promise<void> }) {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const tooShort = pw.length > 0 && pw.length < MIN_MASTER_LEN;
  const mismatch = confirm.length > 0 && confirm !== pw;
  const canSubmit = pw.length >= MIN_MASTER_LEN && confirm === pw && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      await onSetUp(pw);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vault setup failed.");
    } finally {
      setBusy(false);
      setPw("");
      setConfirm("");
    }
  }

  return (
    <div className="psv-enter mt-10">
      <GlassCard className="relative overflow-hidden rounded-2xl border border-violet-500/20 p-7 sm:p-9">
        <div className="psv-glow-violet pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl" />
        <div className="relative flex items-start gap-3">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-violet-300" />
          <div>
            <h2 className="text-xl font-bold tracking-tight">Set up your vault</h2>
            <p className="mt-1 max-w-lg text-sm text-slate-400">
              Choose a master password for this vault. This is{" "}
              <span className="font-semibold text-cyan-300">separate from your PsyberSec account
              sign-in password</span> — it never leaves this device unencrypted, and PsyberSec
              cannot reset it for you if it's lost.
            </p>
          </div>
        </div>

        <div className="psv-stagger relative mt-6 grid gap-4 sm:max-w-sm">
          <LabeledField label="Master password" htmlFor="vault-setup-pw">
            <input
              id="vault-setup-pw"
              type="password"
              autoComplete="new-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="At least 12 characters"
              className="psv-input"
            />
          </LabeledField>
          <LabeledField label="Confirm master password" htmlFor="vault-setup-confirm">
            <input
              id="vault-setup-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter the password above"
              className="psv-input"
            />
          </LabeledField>

          {tooShort && (
            <p className="flex items-center gap-1.5 text-xs text-amber-400">
              <AlertTriangle size={13} /> Needs at least {MIN_MASTER_LEN} characters.
            </p>
          )}
          {mismatch && (
            <p className="flex items-center gap-1.5 text-xs text-amber-400">
              <AlertTriangle size={13} /> Passwords don't match.
            </p>
          )}
          {error && (
            <p className="flex items-center gap-1.5 text-xs text-rose-400">
              <ShieldAlert size={13} /> {error}
            </p>
          )}

          <button
            onClick={submit}
            disabled={!canSubmit}
            className="psv-cta mt-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? <LoaderCircle size={16} className="animate-spin" /> : <KeyRound size={16} />}
            {busy ? "Encrypting..." : "Create vault"}
          </button>
          {done && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-400">
              <Check size={13} /> Vault created. Unlock it below.
            </p>
          )}
        </div>
      </GlassCard>
    </div>
  );
}

function UnlockPanel({
  error: initialError,
  onUnlock,
}: {
  error: string | null;
  onUnlock: (pw: string) => Promise<void>;
}) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  async function submit() {
    if (!pw || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onUnlock(pw);
      // Only clear on success — an ordinary failed unlock should not force
      // the person to retype their password from scratch.
      setPw("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not unlock the vault.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="psv-enter mt-10">
      <GlassCard className="relative overflow-hidden rounded-2xl border border-cyan-500/20 p-7 sm:p-9">
        <div className="psv-glow-cyan pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full blur-3xl" />
        <div className="relative flex items-start gap-3">
          <Lock size={22} className="mt-0.5 shrink-0 text-cyan-300" />
          <div>
            <h2 className="text-xl font-bold tracking-tight">Vault is locked</h2>
            <p className="mt-1 text-sm text-slate-400">
              Enter your vault master password to decrypt your entries for this session.
            </p>
          </div>
        </div>

        <div className="relative mt-6 flex flex-col gap-3 sm:max-w-sm">
          <input
            type="password"
            autoComplete="current-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Master password"
            className="psv-input"
          />
          {error && (
            <p className="flex items-center gap-1.5 text-xs text-rose-400">
              <ShieldAlert size={13} /> {error}
            </p>
          )}
          <button
            onClick={submit}
            disabled={!pw || busy}
            className="psv-cta inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Unlock size={16} />}
            {busy ? "Decrypting..." : "Unlock"}
          </button>
        </div>
      </GlassCard>
    </div>
  );
}

function UnlockedVault({
  masterPassword,
  entries,
  setEntries,
}: {
  masterPassword: string;
  entries: VaultEntry[];
  setEntries: (fn: VaultEntry[] | ((prev: VaultEntry[]) => VaultEntry[])) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [decryptSweep, setDecryptSweep] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDecryptSweep(false), 900);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="mt-10 space-y-8">
      {decryptSweep && <div className="psv-decrypt-sweep" />}

      <section className="psv-enter">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            <ShieldCheck size={15} className="text-emerald-400" />
            Entries
            <Badge className="ml-1">{entries.length}</Badge>
          </h2>
          <button
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:border-violet-300/60 hover:bg-violet-500/20"
          >
            {showAdd ? <X size={14} /> : <Plus size={14} />}
            {showAdd ? "Cancel" : "Add entry"}
          </button>
        </div>

        {showAdd && (
          <AddEntryForm
            masterPassword={masterPassword}
            onAdded={(entry) => {
              setEntries((prev) => [entry, ...prev]);
              setShowAdd(false);
            }}
          />
        )}

        {entries.length === 0 ? (
          <EmptyState className="mt-4">No entries yet. Add your first credential above.</EmptyState>
        ) : (
          <ul className="psv-stagger mt-2 space-y-3">
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                entry={entry}
                onDeleted={() => setEntries((prev) => prev.filter((e) => e.id !== entry.id))}
              />
            ))}
          </ul>
        )}
      </section>

      <TotpSection masterPassword={masterPassword} />
    </div>
  );
}

function AddEntryForm({
  masterPassword,
  onAdded,
}: {
  masterPassword: string;
  onAdded: (entry: VaultEntry) => void;
}) {
  const [label, setLabel] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [notes, setNotes] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = label.trim().length > 0 && password.length > 0 && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const entry = await addVaultEntry({
        masterPassword,
        label: label.trim(),
        username: username.trim(),
        password,
        notes: notes.trim() || undefined,
      });
      onAdded(entry);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the entry.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  }

  return (
    <GlassCard className="psv-enter mb-4 rounded-xl border border-violet-500/20 p-5">
      <div className="psv-stagger grid gap-3 sm:grid-cols-2">
        <LabeledField label="Label" htmlFor="entry-label">
          <input id="entry-label" value={label} onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. GitHub" className="psv-input" />
        </LabeledField>
        <LabeledField label="Username" htmlFor="entry-user">
          <input id="entry-user" value={username} onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. cal@psybersec.dev" className="psv-input" />
        </LabeledField>
        <LabeledField label="Password" htmlFor="entry-pw">
          <div className="relative">
            <input
              id="entry-pw"
              type={reveal ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Entry password"
              className="psv-input pr-10"
            />
            <button
              type="button"
              onClick={() => setReveal((r) => !r)}
              aria-label={reveal ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </LabeledField>
        <LabeledField label="Notes (optional)" htmlFor="entry-notes">
          <input id="entry-notes" value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything else to remember" className="psv-input" />
        </LabeledField>
      </div>

      {error && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-400">
          <ShieldAlert size={13} /> {error}
        </p>
      )}

      <button
        onClick={submit}
        disabled={!canSubmit}
        className="psv-cta mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />}
        {busy ? "Saving..." : "Save entry"}
      </button>
    </GlassCard>
  );
}

function EntryRow({ entry, onDeleted }: { entry: VaultEntry; onDeleted: () => void }) {
  const [reveal, setReveal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    if (!entry.password) return;
    try {
      await navigator.clipboard.writeText(entry.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be unavailable; fail silently rather than logging the secret */
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteVaultEntry(entry.id);
      onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the entry.");
      setDeleting(false);
    }
  }

  return (
    <li className="psv-row group relative flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-violet-400/25 hover:bg-white/[0.04] sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <KeyRound size={14} className="shrink-0 text-violet-300/70" />
          <p className="truncate font-semibold text-slate-100">{entry.label}</p>
        </div>
        {entry.username && <p className="mt-0.5 truncate pl-5 text-xs text-slate-400">{entry.username}</p>}
        {entry.notes && <p className="mt-0.5 truncate pl-5 text-xs text-slate-500">{entry.notes}</p>}
      </div>

      <div className="flex items-center gap-2 sm:shrink-0">
        {entry.password !== undefined && (
          <>
            <span className="psv-mono rounded-lg border border-white/[0.06] bg-black/30 px-2.5 py-1.5 text-xs text-slate-300">
              {reveal ? entry.password : "•".repeat(Math.min(entry.password.length || 8, 14))}
            </span>
            <button
              onClick={() => setReveal((r) => !r)}
              aria-label={reveal ? "Hide password" : "Reveal password"}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-cyan-300"
            >
              {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button
              onClick={copy}
              aria-label="Copy password"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-cyan-300"
            >
              {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
            </button>
          </>
        )}

        {!confirming ? (
          <button
            onClick={() => setConfirming(true)}
            aria-label="Delete entry"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <Trash2 size={15} />
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1">
            <span className="text-xs font-medium text-rose-300">Delete?</span>
            <button
              onClick={confirmDelete}
              disabled={deleting}
              className="rounded-md bg-rose-500/80 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
            >
              {deleting ? <LoaderCircle size={12} className="animate-spin" /> : "Yes"}
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="rounded-md px-2 py-1 text-[11px] font-semibold text-rose-200/70 hover:text-rose-100"
            >
              No
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="absolute -bottom-5 left-4 flex items-center gap-1 text-[11px] text-rose-400">
          <ShieldAlert size={11} /> {error}
        </p>
      )}
    </li>
  );
}

function TotpSection({ masterPassword }: { masterPassword: string }) {
  const [entries, setEntries] = useState<TotpEntrySummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listTotpEntries()
      .then((list) => !cancelled && setEntries(list))
      .catch((e) => !cancelled && setLoadError(e instanceof Error ? e.message : "Could not load entries."));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="psv-enter">
      <div className="mb-4 flex items-center gap-2">
        <RadioTower size={15} className="text-pink-400" />
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
          Authenticator Codes
        </h2>
      </div>

      <GlassCard className="relative overflow-hidden rounded-2xl border border-pink-500/15 p-6">
        <TotpOrbitIllustration />
        <p className="relative max-w-xl text-xs leading-relaxed text-slate-400">
          These codes are one-time passwords for <span className="text-slate-200">other services</span> you
          choose to store here — they are not PsyberSec's own sign-in two-factor authentication.
          They're protected by the same vault master password you just unlocked with.
        </p>

        <div className="relative mt-5">
          {entries === null && !loadError && (
            <div className="space-y-2">
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          )}

          {loadError && (
            <p className="flex items-center gap-1.5 text-xs text-rose-400">
              <ShieldAlert size={13} /> {loadError}
            </p>
          )}

          {entries && entries.length === 0 && (
            <EmptyState>No authenticator entries saved yet.</EmptyState>
          )}

          {entries && entries.length > 0 && (
            <ul className="psv-stagger space-y-2">
              {entries.map((e) => (
                <TotpRow key={e.id} entry={e} masterPassword={masterPassword} />
              ))}
            </ul>
          )}

          <button
            onClick={() => setShowNew((s) => !s)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-pink-400/30 bg-pink-500/10 px-3 py-1.5 text-xs font-semibold text-pink-200 transition hover:border-pink-300/60 hover:bg-pink-500/20"
          >
            {showNew ? <X size={14} /> : <Plus size={14} />}
            {showNew ? "Cancel" : "Add authenticator"}
          </button>

          {showNew && (
            <NewTotpForm
              masterPassword={masterPassword}
              onSaved={(entry) => {
                setEntries((prev) => [...(prev ?? []), entry]);
                setShowNew(false);
              }}
            />
          )}
        </div>
      </GlassCard>
    </section>
  );
}

function TotpOrbitIllustration() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="psv-totp-orbit pointer-events-none absolute -right-6 -top-6 h-32 w-32 opacity-80"
    >
      <circle cx="60" cy="60" r="46" fill="none" stroke="url(#psvPinkRing)" strokeWidth="1" strokeDasharray="3 6" />
      <circle cx="60" cy="60" r="30" fill="none" stroke="url(#psvPinkRing)" strokeWidth="1.2" opacity="0.4" />
      <circle cx="60" cy="14" r="3" fill="#f472b6" className="psv-orbit-dot" />
      <defs>
        <linearGradient id="psvPinkRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function TotpRow({ entry, masterPassword }: { entry: TotpEntrySummary; masterPassword: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (remaining === null || remaining <= 0) return;
    const t = setInterval(() => {
      setRemaining((r) => {
        if (r === null) return r;
        if (r <= 1) {
          setCode(null);
          return null;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [remaining]);

  async function fetchCode() {
    setBusy(true);
    setError(null);
    try {
      const res = await getTotpCode(entry.id, masterPassword);
      setCode(res.code);
      setRemaining(res.secondsRemaining ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate a code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="truncate text-sm font-medium text-slate-200">{entry.accountLabel}</span>

      <div className="flex items-center gap-3">
        {code && (
          <div className="flex items-center gap-2">
            <span className="psv-mono rounded-lg border border-pink-400/30 bg-pink-500/10 px-3 py-1 text-sm tracking-[0.25em] text-pink-200">
              {code}
            </span>
            {remaining !== null && (
              <RemainingRing seconds={remaining} />
            )}
          </div>
        )}
        <button
          onClick={fetchCode}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-pink-300/40 hover:text-pink-200 disabled:opacity-50"
        >
          {busy ? <LoaderCircle size={13} className="animate-spin" /> : <Fingerprint size={13} />}
          {code ? "Refresh" : "Get code"}
        </button>
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-[11px] text-rose-400">
          <ShieldAlert size={11} /> {error}
        </p>
      )}
    </li>
  );
}

function RemainingRing({ seconds }: { seconds: number }) {
  const max = 30;
  const pct = Math.max(0, Math.min(1, seconds / max));
  const circumference = 2 * Math.PI * 9;
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 -rotate-90">
      <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
      <circle
        cx="12" cy="12" r="9" fill="none"
        stroke={pct < 0.2 ? "#fb7185" : "#f472b6"}
        strokeWidth="2.5"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - pct)}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s linear" }}
      />
    </svg>
  );
}

function NewTotpForm({
  masterPassword,
  onSaved,
}: {
  masterPassword: string;
  onSaved: (entry: TotpEntrySummary) => void;
}) {
  const [accountLabel, setAccountLabel] = useState("");
  const [generated, setGenerated] = useState<{ secret: string; uri: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (!accountLabel.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await generateTotpSeed(accountLabel.trim());
      setGenerated(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate a seed.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmSave() {
    if (!generated || busy) return;
    setBusy(true);
    setError(null);
    try {
      const id = await saveTotpEntry(masterPassword, accountLabel.trim(), generated.secret);
      onSaved({ id, accountLabel: accountLabel.trim() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the entry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="psv-enter mt-4 rounded-xl border border-pink-400/20 bg-black/20 p-4">
      {!generated ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={accountLabel}
            onChange={(e) => setAccountLabel(e.target.value)}
            placeholder="Account label, e.g. Proton Mail"
            className="psv-input flex-1"
          />
          <button
            onClick={generate}
            disabled={!accountLabel.trim() || busy}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-pink-500/90 px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-pink-400 disabled:opacity-40"
          >
            {busy ? <LoaderCircle size={13} className="animate-spin" /> : <KeyRound size={13} />}
            Generate seed
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            Seed generated for <span className="font-semibold text-slate-200">{accountLabel}</span>.
            It is <span className="text-amber-300">not saved yet</span> — confirm below to store it
            with your master password.
          </p>
          <div className="psv-mono break-all rounded-lg border border-white/10 bg-black/40 p-3 text-[11px] text-slate-400">
            {generated.secret}
          </div>
          {error && (
            <p className="flex items-center gap-1.5 text-xs text-rose-400">
              <ShieldAlert size={13} /> {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={confirmSave}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-pink-500/90 px-4 py-2 text-xs font-semibold text-black transition hover:bg-pink-400 disabled:opacity-40"
            >
              {busy ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={13} />}
              Confirm and save
            </button>
            <button
              onClick={() => setGenerated(null)}
              className="rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200"
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LabeledField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
      {label}
      {children}
    </label>
  );
}

const VAULT_STYLES = `
.psv-vault { font-feature-settings: "tnum" 1; }
.psv-scanlines {
  background: repeating-linear-gradient(
    to bottom,
    rgba(255,255,255,0.015) 0px,
    rgba(255,255,255,0.015) 1px,
    transparent 1px,
    transparent 3px
  );
  mix-blend-mode: overlay;
}
.psv-input {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 0.75rem;
  padding: 0.65rem 0.85rem;
  font-size: 0.875rem;
  color: #e2e8f0;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.psv-input:focus {
  border-color: rgba(167,139,250,0.6);
  box-shadow: 0 0 0 3px rgba(167,139,250,0.15);
}
.psv-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.psv-cta {
  background: linear-gradient(100deg, #a78bfa, #22d3ee 55%, #f472b6);
  background-size: 220% auto;
  transition: background-position 0.5s ease, transform 0.15s ease;
}
.psv-cta:hover:not(:disabled) { background-position: 100% 0; transform: translateY(-1px); }
.psv-glow-violet { background: radial-gradient(circle, rgba(167,139,250,0.25), transparent 70%); }
.psv-glow-cyan { background: radial-gradient(circle, rgba(34,211,238,0.2), transparent 70%); }

.psv-glitch-title span {
  position: relative;
  display: inline-block;
  background: linear-gradient(100deg, #e9e4ff 0%, #a78bfa 35%, #22d3ee 65%, #f472b6 100%);
  background-size: 250% auto;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: psvShimmer 7s ease-in-out infinite, psvTitleIn 0.7s cubic-bezier(.2,.9,.3,1) both;
}
.psv-glitch-title span::before,
.psv-glitch-title span::after {
  content: attr(data-text);
  position: absolute;
  left: 0; top: 0;
  width: 100%;
  -webkit-background-clip: text; background-clip: text;
  color: transparent;
  opacity: 0;
}
.psv-glitch-title span::before {
  background: linear-gradient(100deg, #22d3ee, #22d3ee);
  -webkit-background-clip: text; background-clip: text;
  animation: psvGlitch1 5.5s steps(1) infinite;
}
.psv-glitch-title span::after {
  background: linear-gradient(100deg, #f472b6, #f472b6);
  -webkit-background-clip: text; background-clip: text;
  animation: psvGlitch2 5.5s steps(1) infinite;
}
@keyframes psvShimmer { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes psvTitleIn { from { opacity: 0; filter: blur(6px); transform: translateY(8px); } to { opacity: 1; filter: blur(0); transform: translateY(0); } }
@keyframes psvGlitch1 {
  0%, 92%, 100% { opacity: 0; transform: translate(0,0); }
  93% { opacity: 0.5; transform: translate(-2px, 1px); }
  95% { opacity: 0; }
}
@keyframes psvGlitch2 {
  0%, 94%, 100% { opacity: 0; transform: translate(0,0); }
  95% { opacity: 0.5; transform: translate(2px, -1px); }
  97% { opacity: 0; }
}

.psv-orbit-ring { transform-origin: 50px 50px; animation: psvSpin 18s linear infinite; }
.psv-orbit-ring-rev { transform-origin: 50px 50px; animation: psvSpin 13s linear infinite reverse; }
.psv-totp-orbit { animation: psvSpin 24s linear infinite; }
.psv-orbit-dot { transform-origin: 60px 60px; }
@keyframes psvSpin { to { transform: rotate(360deg); } }

.psv-lock-core { box-shadow: 0 0 24px -6px rgba(167,139,250,0.5); }

.psv-enter { animation: psvEnter 0.5s cubic-bezier(.2,.9,.3,1) both; }
.psv-stagger > * { animation: psvEnter 0.45s cubic-bezier(.2,.9,.3,1) both; }
.psv-stagger > *:nth-child(1) { animation-delay: 0.02s; }
.psv-stagger > *:nth-child(2) { animation-delay: 0.06s; }
.psv-stagger > *:nth-child(3) { animation-delay: 0.10s; }
.psv-stagger > *:nth-child(4) { animation-delay: 0.14s; }
.psv-stagger > *:nth-child(5) { animation-delay: 0.18s; }
.psv-stagger > *:nth-child(n+6) { animation-delay: 0.2s; }
@keyframes psvEnter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

.psv-row:hover { box-shadow: 0 0 0 1px rgba(167,139,250,0.15), 0 8px 24px -12px rgba(167,139,250,0.3); }

.psv-decrypt-sweep {
  position: fixed;
  inset: 0;
  z-index: 30;
  background: linear-gradient(100deg, #05050a 48%, rgba(34,211,238,0.5) 50%, #05050a 52%);
  transform-origin: left center;
  animation: psvDecrypt 0.9s cubic-bezier(.2,.9,.3,1) forwards;
  pointer-events: none;
}
@keyframes psvDecrypt {
  0% { transform: scaleX(1); opacity: 1; }
  70% { opacity: 1; }
  100% { transform: scaleX(0); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .psv-glitch-title span, .psv-glitch-title span::before, .psv-glitch-title span::after,
  .psv-orbit-ring, .psv-orbit-ring-rev, .psv-totp-orbit,
  .psv-enter, .psv-stagger > *, .psv-decrypt-sweep, .psv-cta {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
`;
