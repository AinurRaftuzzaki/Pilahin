import * as tf from '@tensorflow/tfjs';
import { MODEL_CONFIG, type ModelConfig } from '../config/modelConfig';
import { getLoadedModel, loadModel, type LoadedModel } from './modelLoader';
import { formatPredictions, preprocessImage } from './preprocess';
import type { ImageSource, PredictionResult } from './types';

/**
 * Menjalankan inferensi pada gambar/frame video di luar siklus render React.
 * Seluruh tensor input, intermediate, dan output dibebaskan setelah pembacaan.
 */
export async function predictImage(
  source: ImageSource | tf.Tensor3D,
  config: ModelConfig = MODEL_CONFIG,
  modelOverride?: LoadedModel,
): Promise<PredictionResult> {
  const model = modelOverride ?? getLoadedModel() ?? (await loadModel(config));

  const start = performance.now();

  const outputTensor = tf.tidy(() => {
    const input = preprocessImage(source, config);
    const rawOutput = model.predict(input);
    const tensor = extractOutputTensor(rawOutput);
    return tensor.squeeze();
  });

  let probabilities: Float32Array | Int32Array | Uint8Array;
  try {
    probabilities = await outputTensor.data();
  } finally {
    outputTensor.dispose();
  }

  const inferenceTimeMs = Math.round(performance.now() - start);
  const formatted = formatPredictions(probabilities, config.classes);

  return {
    ...formatted,
    inferenceTimeMs,
    timestamp: Date.now(),
  };
}

function extractOutputTensor(
  output: tf.Tensor | tf.Tensor[] | tf.NamedTensorMap,
): tf.Tensor {
  if (output instanceof tf.Tensor) {
    return output;
  }
  if (Array.isArray(output)) {
    const first = output[0];
    if (!first) {
      throw new Error('Model mengembalikan array tensor kosong.');
    }
    return first;
  }
  const firstNamed = Object.values(output)[0];
  if (!firstNamed) {
    throw new Error('Model mengembalikan NamedTensorMap kosong.');
  }
  return firstNamed;
}
