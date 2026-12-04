import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  KeyRound,
  Check,
  Trash2,
  ShieldAlert,
  LoaderCircle,
  Zap,
  ShieldCheck,
  CreditCard,
  ExternalLink,
  Settings2,
  X,
  CheckCircle2,
  Circle,
  LockKeyhole,
  Radar,
  FlaskConical,
  Database,
  BellRing,
  Sparkles,
} from "lucide-react";
import { PageSweep } from "@/components/primitives/PageSweep";
import { Layers, Sun, Moon } from "lucide-react";
import { useAppearance } from "@/lib/appearance-store";
import { CanvasThumbnail, CANVAS_OPTIONS } from "@/components/canvas/CanvasThumbnail";
import { GlassCard } from "@/components/primitives/GlassCard";
import { Badge } from "@/components/primitives/Badge";
import { Skeleton } from "@/components/primitives/Skeleton";
import {
  PROVIDERS,
  deleteProviderKey,
  getProviderStatus,
  saveProviderKey,
  type ProviderId,
  type ProviderStatus,
} from "@/lib/settings-api";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"appearance" | "configuration">("configuration");

  return (
    <div className="pss-settings relative min-h-[calc(100vh-3.5rem)]">
      <PageSweep />
      <style>{SETTINGS_STYLES}</style>
      <div className="pss-grid pointer-events-none fixed inset-0 z-10 opacity-[0.25]" />

      <div className="relative z-20 mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <SettingsHero />

        <div className="mt-8 flex gap-6 border-b border-white/10" role="tablist" aria-label="Settings sections">
          <button
            id="settings-appearance-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === "appearance"}
            aria-controls="settings-appearance-panel"
            onClick={() => setActiveTab("appearance")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${activeTab === "appearance" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-500 hover:text-slate-200"}`}
          >
            Appearance
          </button>
          <button
            id="settings-configuration-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === "configuration"}
            aria-controls="settings-configuration-panel"
            onClick={() => setActiveTab("configuration")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${activeTab === "configuration" ? "border-violet-400 text-violet-300" : "border-transparent text-slate-500 hover:text-slate-200"}`}
          >
            Configuration
          </button>
        </div>

        <section
          id="settings-appearance-panel"
          role="tabpanel"
          aria-labelledby="settings-appearance-tab"
          hidden={activeTab !== "appearance"}
          className="pss-enter mt-8"
        >
          <AppearanceSection />
        </section>

        <section
          id="settings-configuration-panel"
          role="tabpanel"
          aria-labelledby="settings-configuration-tab"
          hidden={activeTab !== "configuration"}
          className="pss-enter mt-8"
        >
          <div className="mb-10">
            <div className="mb-4 flex items-center gap-2">
              <KeyRound size={15} className="text-cyan-300" />
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
                Provider API Keys
              </h2>
            </div>
            <div className="pss-stagger grid gap-4 sm:grid-cols-3">
              {PROVIDERS.map((p) => (
                <ProviderCard key={p.id} provider={p.id} label={p.label} kind={p.kind} />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-4 flex items-center gap-2">
              <CreditCard size={15} className="text-violet-300" />
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
                Billing
              </h2>
            </div>
            <BillingPanel />
          </div>
        </section>
      </div>
    </div>
  );
}

function SettingsHero() {
  return (
    <header className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="mb-3 inline-flex items-center gap-2 text-[11px] tracking-[0.35em] text-violet-300/70">
          <Settings2 size={14} className="text-cyan-400" />
          SYSTEM CONFIGURATION
        </div>
        <h1 className="pss-title text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl">
          SETTINGS
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
          Manage the keys that power PsyberSec's AI and scanning features, and your subscription.
        </p>
      </div>
      <KeyRingIllustration />
    </header>
  );
}

function KeyRingIllustration() {
  return (
    <div className="relative hidden h-24 w-24 shrink-0 items-center justify-center sm:flex">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full pss-ring-spin">
        <defs>
          <linearGradient id="pssRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <rect
            key={deg}
            x="48" y="6" width="4" height="12" rx="1"
            fill="url(#pssRing)"
            opacity="0.7"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        <circle cx="50" cy="50" r="28" fill="none" stroke="url(#pssRing)" strokeWidth="1" opacity="0.35" />
      </svg>
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/10 text-cyan-300">
        <KeyRound size={18} />
      </div>
    </div>
  );
}

function ProviderCard({
  provider,
  label,
  kind,
}: {
  provider: ProviderId;
  label: string;
  kind: "llm" | "scanner";
}) {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProviderStatus(provider)
      .then((s) => !cancelled && setStatus(s))
      .catch((e) => !cancelled && setLoadError(e instanceof Error ? e.message : "Could not load status."));
    return () => {
      cancelled = true;
    };
  }, [provider]);

  async function save() {
    if (!key.trim() || saving) return;
    setSaving(true);
    setSaveErr(null);
    setSaveMsg(null);
    try {
      await saveProviderKey(provider, key.trim());
      setStatus({ provider, hasKey: true });
      setSaveMsg("Saved");
      setTimeout(() => setSaveMsg(null), 2000);
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "Could not save the key.");
    } finally {
      setSaving(false);
      setKey("");
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteErr(null);
    try {
      await deleteProviderKey(provider);
      setStatus({ provider, hasKey: false });
      setConfirmingDelete(false);
    } catch (e) {
      setDeleteErr(e instanceof Error ? e.message : "Could not delete the key.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <GlassCard className="pss-card relative overflow-hidden rounded-2xl border border-white/[0.07] p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold tracking-tight text-slate-100">{label}</p>
          <p className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-500">
            {kind === "llm" ? "AI retrieval model" : "File/hash scanning"}
          </p>
        </div>
        {status === null && !loadError ? (
          <Skeleton className="h-6 w-20 rounded-full" />
        ) : loadError ? (
          <Badge className="border-rose-500/30 text-rose-300">Unknown</Badge>
        ) : status?.hasKey ? (
          <Badge className="border-emerald-500/30 text-emerald-300">Configured</Badge>
        ) : (
          <Badge className="border-slate-500/30 text-slate-400">Not set</Badge>
        )}
      </div>

      {loadError && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-400">
          <ShieldAlert size={12} /> {loadError}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2">
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={status?.hasKey ? "Replace key" : "Enter API key"}
          className="pss-input"
          autoComplete="off"
        />
        <div className="flex items-center gap-2">
          <button
            onClick={save}
            disabled={!key.trim() || saving}
            className="pss-cta inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={13} />}
            {saving ? "Saving..." : "Save"}
          </button>

          {status?.hasKey && !confirmingDelete && (
            <button
              onClick={() => setConfirmingDelete(true)}
              aria-label={`Delete ${label} key`}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        {confirmingDelete && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2">
            <span className="text-[11px] font-medium text-rose-300">Delete this key?</span>
            <div className="flex gap-1.5">
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-md bg-rose-500/80 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
              >
                {deleting ? <LoaderCircle size={11} className="animate-spin" /> : "Delete"}
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                className="rounded-md px-2 py-1 text-[11px] font-semibold text-rose-200/70 hover:text-rose-100"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {saveMsg && (
          <p className="flex items-center gap-1.5 text-[11px] text-emerald-400">
            <Check size={11} /> {saveMsg}
          </p>
        )}
        {saveErr && (
          <p className="flex items-center gap-1.5 text-[11px] text-rose-400">
            <ShieldAlert size={11} /> {saveErr}
          </p>
        )}
        {deleteErr && (
          <p className="flex items-center gap-1.5 text-[11px] text-rose-400">
            <ShieldAlert size={11} /> {deleteErr}
          </p>
        )}
      </div>
    </GlassCard>
  );
}

function BillingPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  function closeOverlay() {
    setIsOpen(false);
    setCheckoutNotice(false);
  }

  return (
    <GlassCard className="pss-billing relative overflow-hidden rounded-2xl border border-violet-500/20 p-7 sm:p-9">
      <div className="pss-portal-glow pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-violet-300" />
          <div>
            <h3 className="text-lg font-bold tracking-tight">Upgrade subscription</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Compare plans and preview what a PsyberSec Pro upgrade could include.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="pss-portal-btn group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Zap size={16} className="transition group-hover:scale-110" />
          Upgrade
          <ExternalLink size={14} className="opacity-70" />
        </button>
      </div>

      {isOpen && createPortal((
        <div
          className="pss-upgrade-backdrop fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeOverlay();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-title"
            aria-describedby="upgrade-description"
            className="pss-upgrade-panel relative my-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-violet-300/20 bg-[#090812]/95 shadow-[0_30px_120px_-25px_rgba(139,92,246,0.55)] backdrop-blur-2xl"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.2),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(34,211,238,0.1),transparent_45%)]" />
            <div className="relative max-h-[90vh] overflow-y-auto p-5 sm:p-8 lg:p-10">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-violet-200">
                    <Sparkles size={13} /> Plan preview
                  </div>
                  <h2 id="upgrade-title" className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                    Choose your <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-cyan-200 bg-clip-text text-transparent">level of defense</span>
                  </h2>
                  <p id="upgrade-description" className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                    See what stays free and what the Pro experience could unlock.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeOverlay}
                  aria-label="Close upgrade preview"
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-400 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-7 grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.09] bg-white/[0.025] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.22em] text-slate-400">Free</p>
                      <h3 className="mt-1 text-2xl font-bold text-white">Essential protection</h3>
                    </div>
                    <ShieldCheck className="text-slate-400" size={23} />
                  </div>
                  <p className="mt-2 text-sm text-slate-500">The core tools to check and understand everyday risks.</p>
                  <ul className="mt-6 space-y-4">
                    {[
                      "Core security checks and guided findings",
                      "Current Wi-Fi connection safety check",
                      "Standard threat intelligence corpus",
                      "Manual scans when you need them",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-cyan-300/70" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative rounded-2xl border border-violet-300/35 bg-gradient-to-br from-violet-500/[0.13] via-white/[0.04] to-cyan-400/[0.08] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-6">
                  <div className="absolute right-5 top-5 rounded-full border border-cyan-200/20 bg-cyan-300/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-200">Pro</div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl border border-violet-200/20 bg-violet-300/10 p-2.5 text-violet-200"><Zap size={20} /></div>
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.22em] text-violet-200/70">Pro</p>
                      <h3 className="mt-1 text-2xl font-bold text-white">Expanded defense</h3>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">A broader, always-on security toolkit concept.</p>
                  <ul className="mt-5 space-y-3.5">
                    {[
                      { icon: LockKeyhole, text: "Encrypted, device-wide VPN tunnel" },
                      { icon: Radar, text: "Full nearby Wi-Fi network scan" },
                      { icon: FlaskConical, text: "Local sandbox for malware testing" },
                      { icon: Database, text: "Expanded threat research corpus" },
                      { icon: BellRing, text: "Real-time exposure alerts for watched domains and files" },
                    ].map(({ icon: Icon, text }) => (
                      <li key={text} className="flex items-start gap-3 text-sm text-slate-200">
                        <Icon size={17} className="mt-0.5 shrink-0 text-cyan-200" /> {text}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-4 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center">
                <p className="max-w-lg text-xs leading-relaxed text-slate-500">
                  Demo preview only. Plan features and checkout are not connected to a payment service.
                </p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeOverlay}
                    className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    Maybe later
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutNotice(true)}
                    className="pss-portal-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-black"
                  >
                    <Zap size={16} /> Go to checkout <ExternalLink size={14} />
                  </button>
                </div>
              </div>
              {checkoutNotice && (
                <p role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.06] px-4 py-3 text-xs text-cyan-100/80">
                  <Circle size={8} className="fill-cyan-300 text-cyan-300" /> Checkout is a demo and is not connected.
                </p>
              )}
            </div>
          </div>
        </div>
      ), document.body)}
    </GlassCard>
  );
}

const SETTINGS_STYLES = `
.pss-settings { font-feature-settings: "tnum" 1; }
.pss-upgrade-backdrop { background: rgba(3, 3, 10, 0.78); animation: pssBackdropIn 220ms ease-out both; }
.pss-upgrade-panel { animation: pssPanelIn 420ms cubic-bezier(.16,1,.3,1) both; transform-origin: 50% 65%; }
@keyframes pssBackdropIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes pssPanelIn { from { opacity: 0; transform: translateY(24px) scale(.975); filter: blur(8px); } to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); } }
.pss-grid {
  background-image:
    linear-gradient(rgba(167,139,250,0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(167,139,250,0.06) 1px, transparent 1px);
  background-size: 34px 34px;
}
.pss-title {
  background: linear-gradient(100deg, #22d3ee 0%, #a78bfa 50%, #f472b6 100%);
  background-size: 220% auto;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: pssShimmer 8s ease-in-out infinite, pssIn 0.7s cubic-bezier(.2,.9,.3,1) both;
}
@keyframes pssShimmer { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes pssIn { from { opacity: 0; filter: blur(6px); transform: translateY(8px); } to { opacity: 1; filter: blur(0); transform: translateY(0); } }

.pss-ring-spin { animation: pssSpin 20s linear infinite; transform-origin: 50px 50px; }
@keyframes pssSpin { to { transform: rotate(360deg); } }

.pss-input {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 0.65rem;
  padding: 0.55rem 0.75rem;
  font-size: 0.8rem;
  color: #e2e8f0;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.pss-input:focus { border-color: rgba(34,211,238,0.6); box-shadow: 0 0 0 3px rgba(34,211,238,0.12); }

.pss-cta {
  background: linear-gradient(100deg, #22d3ee, #a78bfa);
  background-size: 200% auto;
  transition: background-position 0.4s ease, transform 0.15s ease;
}
.pss-cta:hover:not(:disabled) { background-position: 100% 0; transform: translateY(-1px); }

.pss-card { transition: transform 0.25s ease, box-shadow 0.25s ease; }
.pss-card:hover { transform: translateY(-2px); box-shadow: 0 16px 32px -20px rgba(167,139,250,0.4); }

.pss-portal-glow { background: radial-gradient(circle, rgba(167,139,250,0.3), transparent 70%); animation: pssPulse 4s ease-in-out infinite; }
@keyframes pssPulse { 0%,100% { opacity: 0.6; } 50% { opacity: 1; } }

.pss-portal-btn {
  background: linear-gradient(100deg, #a78bfa, #22d3ee 50%, #a78bfa);
  background-size: 260% auto;
  box-shadow: 0 0 28px -8px rgba(167,139,250,0.6);
  transition: background-position 0.6s ease, transform 0.15s ease, box-shadow 0.3s ease;
}
.pss-portal-btn:hover:not(:disabled) {
  background-position: 100% 0;
  transform: translateY(-1px);
  box-shadow: 0 0 36px -6px rgba(34,211,238,0.7);
}

.pss-enter { animation: pssEnter 0.5s cubic-bezier(.2,.9,.3,1) both; }
.pss-stagger > * { animation: pssEnter 0.45s cubic-bezier(.2,.9,.3,1) both; }
.pss-stagger > *:nth-child(1) { animation-delay: 0.02s; }
.pss-stagger > *:nth-child(2) { animation-delay: 0.08s; }
.pss-stagger > *:nth-child(3) { animation-delay: 0.14s; }
@keyframes pssEnter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

@media (prefers-reduced-motion: reduce) {
  .pss-title, .pss-ring-spin, .pss-cta, .pss-card, .pss-portal-glow, .pss-portal-btn,
  .pss-upgrade-backdrop, .pss-upgrade-panel,
  .pss-enter, .pss-stagger > * {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
`;


// -------------------------------------------------------------
// Appearance Section: Canvas Atmosphere + Theme Toggle
// -------------------------------------------------------------
function AppearanceSection() {
  const { canvas, theme, setCanvas, setTheme } = useAppearance();

  return (
    <div>
      {/* Section header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Layers size={15} className="text-violet-300" />
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Appearance
          </h2>
        </div>

        {/* Theme Toggle */}
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              theme === 'dark'
                ? 'bg-violet/25 text-violet-200 shadow-[0_0_12px_-3px_rgba(139,92,246,0.6)]'
                : 'text-white/40 hover:text-white/70'
            }`}
          >
            <Moon size={12} />
            Dark
          </button>
          <button
            type="button"
            onClick={() => setTheme('bright')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              theme === 'bright'
                ? 'bg-cyan/20 text-cyan-200 shadow-[0_0_12px_-3px_rgba(34,211,238,0.5)]'
                : 'text-white/40 hover:text-white/70'
            }`}
          >
            <Sun size={12} />
            Bright
          </button>
        </div>
      </div>

      {/* Canvas Atmosphere label */}
      <p className="mb-3 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-white/40">
        Canvas atmosphere
      </p>

      {/* 2-col canvas picker grid */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CANVAS_OPTIONS.map((opt) => (
          <CanvasThumbnail
            key={opt.id}
            id={opt.id}
            theme={theme}
            selected={canvas === opt.id}
            onClick={() => setCanvas(opt.id)}
          />
        ))}
      </div>

      <p className="mt-3 font-mono text-[0.6rem] text-white/30">
        Appearance settings are scoped to the PsyberSec workspace. Changes take effect inside PsyberSec.
      </p>
    </div>
  );
}
