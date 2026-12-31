import { create } from 'zustand';
import { MODEL_CONFIG } from '../config/modelConfig';
import { getActiveBackend, initTfBackend } from '../ml/backend';
import { loadModel } from '../ml/modelLoader';
import {
  ModelLoadError,
  type BackendName,
  type ModelStatus,
  type PredictionResult,
} from '../ml/types';

export type AppMode = 'camera' | 'upload';

interface AppState {
  modelStatus: ModelStatus;
  backend: BackendName | null;
  errorMessage: string | null;
  activeMode: AppMode;
  latestPrediction: PredictionResult | null;
  inferenceFps: number;
  initializeModel: () => Promise<void>;
  setActiveMode: (mode: AppMode) => void;
  setPrediction: (result: PredictionResult, fps?: number) => void;
  clearPrediction: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  modelStatus: 'idle',
  backend: null,
  errorMessage: null,
  activeMode: 'camera',
  latestPrediction: null,
  inferenceFps: 0,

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

  setActiveMode: (mode) => set({ activeMode: mode, latestPrediction: null, inferenceFps: 0 }),

  setPrediction: (result, fps) =>
    set({
      latestPrediction: result,
      inferenceFps: typeof fps === 'number' ? fps : get().inferenceFps,
    }),

  clearPrediction: () => set({ latestPrediction: null, inferenceFps: 0 }),
}));
