import { create } from 'zustand';
import type { DetectorProvider } from './detectors-api';

// Shared provider/model selection across all three detector pages — a
// person who picks Gemini + Flash-Lite on the scam-message page shouldn't
// have to re-pick it on the code-vuln page. Genuinely shared state, per
// the heavy-ui library-discipline note ("a tiny state store if state is
// genuinely shared across components").

interface DetectorPrefsState {
  provider: DetectorProvider;
  modelId: string | null;
  setProvider: (p: DetectorProvider) => void;
  setModelId: (id: string) => void;
}

export const useDetectorPrefs = create<DetectorPrefsState>((set) => ({
  provider: 'gemini',
  modelId: null,
  setProvider: (provider) => set({ provider, modelId: null }),
  setModelId: (modelId) => set({ modelId }),
}));
