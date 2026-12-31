import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-wasm';
import type { BackendName } from './types';

const BACKEND_PRIORITY: readonly BackendName[] = ['webgl', 'wasm', 'cpu'];

let initializedBackend: BackendName | null = null;

/**
 * Menginisialisasi backend TensorFlow.js dengan prioritas WebGL,
 * lalu fallback otomatis ke WASM atau CPU jika tidak didukung.
 */
export async function initTfBackend(): Promise<BackendName> {
  if (initializedBackend && tf.getBackend() === initializedBackend) {
    return initializedBackend;
  }

  for (const backend of BACKEND_PRIORITY) {
    try {
      const success = await tf.setBackend(backend);
      if (success) {
        await tf.ready();
        initializedBackend = backend;
        return backend;
      }
    } catch {
      // Coba backend berikutnya jika inisialisasi gagal.
    }
  }

  await tf.ready();
  const active = tf.getBackend();
  initializedBackend =
    active === 'webgl' || active === 'wasm' || active === 'cpu' ? active : 'cpu';
  return initializedBackend;
}

export function getActiveBackend(): BackendName | null {
  const current = tf.getBackend();
  if (current === 'webgl' || current === 'wasm' || current === 'cpu') {
    return current;
  }
  return null;
}

export function resetBackendCache(): void {
  initializedBackend = null;
}
