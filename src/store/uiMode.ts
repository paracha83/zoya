import { create } from 'zustand';
import { env } from '../lib/env';
import type { InterfaceMode } from '../types/db';
import { updateUserSettings } from '../services/dataService';

interface UiModeState {
  mode: InterfaceMode;
  thinkingMode: boolean;
  liveGeminiMode: boolean;
  isOffline: boolean;
  setMode: (mode: InterfaceMode) => void;
  toggleMode: () => void;
  setThinkingMode: (enabled: boolean) => void;
  toggleThinkingMode: () => void;
  setLiveGeminiMode: (enabled: boolean) => void;
  setOffline: (offline: boolean) => void;
}

export const useUiModeStore = create<UiModeState>((set, get) => ({
  mode: 'hud',
  thinkingMode: false,
  liveGeminiMode: !env.VITE_USE_MOCK_AI,
  isOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
  setMode: (mode) => {
    set({ mode });
    void updateUserSettings({ interface_mode: mode });
  },
  toggleMode: () => {
    const next: InterfaceMode = get().mode === 'hud' ? 'classic' : 'hud';
    set({ mode: next });
    void updateUserSettings({ interface_mode: next });
  },
  setThinkingMode: (thinkingMode) => set({ thinkingMode }),
  toggleThinkingMode: () => set((s) => ({ thinkingMode: !s.thinkingMode })),
  setLiveGeminiMode: (liveGeminiMode) => set({ liveGeminiMode }),
  setOffline: (isOffline) => set({ isOffline }),
}));
