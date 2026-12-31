import { create } from 'zustand';
import { MODEL_CONFIG } from '../config/modelConfig';
import { getActiveBackend, initTfBackend } from '../ml/backend';
import { loadModel } from '../ml/modelLoader';
import { ModelLoadError, type BackendName, type ModelStatus } from '../ml/types';

interface AppState {
  modelStatus: ModelStatus;
  backend: BackendName | null;
  errorMessage: string | null;
  initializeModel: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  modelStatus: 'idle',
  backend: null,
  errorMessage: null,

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
}));
