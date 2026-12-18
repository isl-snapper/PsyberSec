import { create } from 'zustand';

// Shared provider/model selection across all three detector pages — a
// person who picks Gemini + Flash-Lite on the scam-message page shouldn't
// have to re-pick it on the code-vuln page. Genuinely shared state, per
// the heavy-ui library-discipline note ("a tiny state store if state is
// genuinely shared across components").

interface DetectorPrefsState {
  modelId: string | null;
  setModelId: (id: string) => void;
}

export const useDetectorPrefs = create<DetectorPrefsState>((set) => ({
  modelId: null,
  setModelId: (modelId) => set({ modelId }),
}));
