import { useEffect, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { listModels, type ModelInfo, type DetectorProvider } from '@/lib/detectors-api';
import { useDetectorPrefs } from '@/lib/detector-store';
import { clsx } from '@/lib/clsx';

// Lets the person pick Gemini or OpenRouter and then a specific model from
// the LIVE list the backend fetches (never a hardcoded "best model" name,
// matching the backend's own design decision in Module 2 — model lineups
// drift). Recommended models sort first and carry a visible reason.

export function ModelPicker() {
  const { provider, modelId, setProvider, setModelId } = useDetectorPrefs();
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listModels(provider)
      .then((list) => {
        setModels(list);
        const recommended = list.find((m) => m.recommended);
        if (recommended) setModelId(recommended.id);
        else if (list[0]) setModelId(list[0].id);
      })
      .catch((e) => setError(e.message ?? 'Could not load models — check your API key in Settings.'))
      .finally(() => setLoading(false));
  }, [provider]); // eslint-disable-line react-hooks/exhaustive-deps

  const selected = models.find((m) => m.id === modelId);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-lg border border-white/10 bg-white/[0.02] p-1">
        {(['gemini', 'openrouter'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setProvider(p)}
            className={clsx(
              'rounded-md px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-all',
              provider === p ? 'bg-violet/15 text-white' : 'text-white/40 hover:text-white/70',
            )}
          >
            {p}
          </button>
        ))}
      </div>

      {provider === 'gemini' && (
        <span className="font-mono text-[0.62rem] text-white/35">
          Gemini’s live model list does not report free-tier eligibility or pricing.
        </span>
      )}

      <div className="relative">
        <button
          onClick={() => setOpen((o) => !o)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-white/80 hover:border-violet/40 disabled:opacity-50"
        >
          {loading ? (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-white/70" />
          ) : selected?.recommended ? (
            <Sparkles className="h-3 w-3 text-magenta-soft" />
          ) : null}
          <span className="font-mono">{selected?.displayName ?? (loading ? 'Loading…' : 'Select model')}</span>
          <ChevronDown className="h-3 w-3 text-white/40" />
        </button>

        {open && models.length > 0 && (
          <div className="absolute right-0 top-full z-20 mt-2 w-72 rounded-xl border border-white/10 bg-surface-raised/95 p-1.5 shadow-2xl backdrop-blur-xl">
            {models.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setModelId(m.id);
                  setOpen(false);
                }}
                className={clsx(
                  'flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-colors',
                  m.id === modelId ? 'bg-violet/10' : 'hover:bg-white/[0.04]',
                )}
              >
                <span className="flex items-center gap-1.5 font-mono text-xs text-white/85">
                  {m.recommended && <Sparkles className="h-3 w-3 text-magenta-soft" />}
                  {m.displayName}
                </span>
                <span className="text-[0.62rem] uppercase tracking-wide text-white/35">
                  {m.costTier === 'free' ? 'Free tier' : m.costTier === 'paid' ? 'Paid' : 'Pricing not reported'}
                  {m.supportsStructuredOutput === false ? ' · JSON output unsupported' : ''}
                </span>
                {m.recommendationReason && (
                  <span className="text-[0.68rem] text-white/40">{m.recommendationReason}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <span className="font-mono text-xs text-danger-soft">{error}</span>}
    </div>
  );
}
