import { create } from 'zustand';
import { MODEL_CONFIG } from '../config/modelConfig';
import { getActiveBackend, initTfBackend } from '../ml/backend';
import { clampThreshold } from '../ml/confidence';
import { loadModel } from '../ml/modelLoader';
import {
  ModelLoadError,
  type BackendName,
  type ModelStatus,
  type PredictionResult,
} from '../ml/types';
import {
  addHistoryItem,
  clearHistory,
  deleteHistoryItem,
  getHistoryItems,
  type HistoryItem,
  type NewHistoryItem,
} from '../storage/historyDb';

export type AppTab = 'camera' | 'upload' | 'history' | 'info';

interface AppState {
  modelStatus: ModelStatus;
  backend: BackendName | null;
  errorMessage: string | null;
  activeTab: AppTab;
  latestPrediction: PredictionResult | null;
  inferenceFps: number;
  confidenceThreshold: number;
  history: HistoryItem[];
  historyLoaded: boolean;
  initializeModel: () => Promise<void>;
  setActiveTab: (tab: AppTab) => void;
  setPrediction: (result: PredictionResult, fps?: number) => void;
  clearPrediction: () => void;
  setConfidenceThreshold: (value: number) => void;
  loadHistory: () => Promise<void>;
  saveToHistory: (item: NewHistoryItem) => Promise<void>;
  removeHistoryItem: (id: string) => Promise<void>;
  clearAllHistory: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  modelStatus: 'idle',
  backend: null,
  errorMessage: null,
  activeTab: 'camera',
  latestPrediction: null,
  inferenceFps: 0,
  confidenceThreshold: MODEL_CONFIG.defaultConfidenceThreshold,
  history: [],
  historyLoaded: false,

  initializeModel: async () => {
    const current = get().modelStatus;
    if (current === 'loading' || current === 'ready') {
      return;
    }

    set({ modelStatus: 'loading', errorMessage: null });

    try {
      const backend = await initTfBackend();
      set({ backend });

      await loadModel(MODEL_CONFIG);
      set({
        modelStatus: 'ready',
        backend: getActiveBackend() ?? backend,
        errorMessage: null,
      });
    } catch (err) {
      const backend = getActiveBackend();
      if (err instanceof ModelLoadError && err.code === 'NOT_FOUND') {
        set({
          modelStatus: 'unavailable',
          backend,
          errorMessage: err.message,
        });
        return;
      }

      set({
        modelStatus: 'error',
        backend,
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat memuat model.',
      });
    }
  },

  setActiveTab: (tab) =>
    set({ activeTab: tab, latestPrediction: null, inferenceFps: 0 }),

  setPrediction: (result, fps) =>
    set({
      latestPrediction: result,
      inferenceFps: typeof fps === 'number' ? fps : get().inferenceFps,
    }),

  clearPrediction: () => set({ latestPrediction: null, inferenceFps: 0 }),

  setConfidenceThreshold: (value) =>
    set({ confidenceThreshold: clampThreshold(value) }),

  loadHistory: async () => {
    try {
      const items = await getHistoryItems();
      set({ history: items, historyLoaded: true });
    } catch {
      set({ historyLoaded: true });
    }
  },

  saveToHistory: async (item) => {
    try {
      const saved = await addHistoryItem(item);
      set({ history: [saved, ...get().history].slice(0, 50) });
    } catch {
      // Abaikan kegagalan penyimpanan agar tidak mengganggu inferensi utama.
    }
  },

  removeHistoryItem: async (id) => {
    try {
      await deleteHistoryItem(id);
      set({ history: get().history.filter((entry) => entry.id !== id) });
    } catch {
      // Abaikan error penyimpanan.
    }
  },

  clearAllHistory: async () => {
    try {
      await clearHistory();
      set({ history: [] });
    } catch {
      // Abaikan error penyimpanan.
    }
  },
}));
