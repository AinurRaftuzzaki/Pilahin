import * as tf from '@tensorflow/tfjs';
import { MODEL_CONFIG, type ModelConfig } from '../config/modelConfig';
import { initTfBackend } from './backend';
import { ModelLoadError } from './types';

export type LoadedModel = tf.LayersModel | tf.GraphModel;

let cachedModel: LoadedModel | null = null;
let loadingPromise: Promise<LoadedModel> | null = null;

/**
 * Memuat model TF.js sesuai konfigurasi dan melakukan warmup satu kali
 * agar inferensi pertama tidak mengalami lag kompilasi shader.
 */
export async function loadModel(
  config: ModelConfig = MODEL_CONFIG,
): Promise<LoadedModel> {
  if (cachedModel) {
    return cachedModel;
  }
  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    try {
      await initTfBackend();
    } catch (err) {
      throw new ModelLoadError(
        'Gagal menginisialisasi backend TensorFlow.js di browser.',
        'BACKEND_FAILED',
        err,
      );
    }

    try {
      await assertModelManifestExists(config.modelPath);

      const model =
        config.modelFormat === 'graph'
          ? await tf.loadGraphModel(config.modelPath)
          : await tf.loadLayersModel(config.modelPath);

      warmupModel(model, config);
      cachedModel = model;
      return model;
    } catch (err) {
      if (err instanceof ModelLoadError) {
        throw err;
      }
      throw new ModelLoadError(
        `Model gagal dimuat dari ${config.modelPath}. Pastikan file model.json dan bobot (.bin) valid.`,
        'INVALID_MODEL',
        err,
      );
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

async function assertModelManifestExists(modelPath: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(modelPath, { method: 'HEAD' });
    if (response.status === 405) {
      response = await fetch(modelPath, { method: 'GET' });
    }
  } catch (err) {
    throw new ModelLoadError(
      `Tidak dapat mengakses ${modelPath}. Periksa koneksi atau file di folder public/model.`,
      'NOT_FOUND',
      err,
    );
  }

  if (!response.ok) {
    throw new ModelLoadError(
      `Model belum tersedia di ${modelPath} (HTTP ${response.status}). Letakkan model.json dan file bobot di folder public/model.`,
      'NOT_FOUND',
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('text/html')) {
    throw new ModelLoadError(
      `Model belum tersedia di ${modelPath}. Letakkan model.json dan file bobot di folder public/model.`,
      'NOT_FOUND',
    );
  }
}

function warmupModel(model: LoadedModel, config: ModelConfig): void {
  tf.tidy(() => {
    const dummy = tf.zeros([
      1,
      config.inputSize.height,
      config.inputSize.width,
      3,
    ]);
    const out = model.predict(dummy);
    if (Array.isArray(out)) {
      out.forEach((t) => t.dispose());
    } else if (out instanceof tf.Tensor) {
      out.dispose();
    }
  });
}

export function getLoadedModel(): LoadedModel | null {
  return cachedModel;
}

export function disposeModel(): void {
  if (cachedModel) {
    cachedModel.dispose();
    cachedModel = null;
  }
  loadingPromise = null;
}
