import * as tf from '@tensorflow/tfjs';
import type { ModelConfig, NormalizationMode } from '../config/modelConfig';
import type { ClassScore, ImageSource } from './types';

/**
 * Menormalisasi tensor piksel [0, 255] sesuai mode pelatihan model.
 */
export function normalizePixels(
  tensor: tf.Tensor,
  mode: NormalizationMode,
): tf.Tensor {
  return tf.tidy(() => {
    const floatTensor = tensor.toFloat();
    switch (mode) {
      case 'minus-one-to-one':
        return floatTensor.div(127.5).sub(1);
      case 'zero-to-one':
        return floatTensor.div(255);
      case 'none':
        return floatTensor;
    }
  });
}

/**
 * Mengubah sumber gambar (atau Tensor3D) menjadi batch tensor [1, H, W, 3]
 * yang siap dimasukkan ke model. Semua tensor perantara dibebaskan otomatis.
 */
export function preprocessImage(
  source: ImageSource | tf.Tensor3D,
  config: Pick<ModelConfig, 'inputSize' | 'normalization'>,
): tf.Tensor4D {
  return tf.tidy(() => {
    const rawTensor =
      source instanceof tf.Tensor ? source : tf.browser.fromPixels(source, 3);

    const resized = tf.image.resizeBilinear(
      rawTensor,
      [config.inputSize.height, config.inputSize.width],
      false,
    );

    const normalized = normalizePixels(resized, config.normalization);
    return normalized.expandDims(0) as tf.Tensor4D;
  });
}

/**
 * Memetakan array probabilitas mentah dari model ke daftar skor terurut.
 * Mendukung output softmax (panjang == jumlah kelas) maupun sigmoid biner (panjang == 1 untuk 2 kelas).
 */
export function formatPredictions(
  probabilities: ArrayLike<number>,
  classes: readonly string[],
): {
  topClass: string;
  confidence: number;
  scores: readonly ClassScore[];
} {
  if (classes.length === 0) {
    throw new Error('Daftar kelas model tidak boleh kosong.');
  }

  let normalizedProbs: number[];

  if (probabilities.length === 1 && classes.length === 2) {
    const p1 = Number(probabilities[0]);
    normalizedProbs = [1 - p1, p1];
  } else if (probabilities.length === classes.length) {
    normalizedProbs = Array.from(probabilities, (v) => Number(v));
  } else {
    throw new Error(
      `Jumlah output model (${probabilities.length}) tidak cocok dengan jumlah kelas di konfigurasi (${classes.length}).`,
    );
  }

  const scores: ClassScore[] = classes
    .map((className, index) => ({
      className,
      probability: clampProbability(normalizedProbs[index] ?? 0),
    }))
    .sort((a, b) => b.probability - a.probability);

  const top = scores[0];
  if (!top) {
    throw new Error('Gagal menentukan kelas teratas dari output model.');
  }

  return {
    topClass: top.className,
    confidence: top.probability,
    scores,
  };
}

function clampProbability(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
