import type { PredictionResult } from './types';

export interface EvaluatedPrediction {
  readonly isUncertain: boolean;
  readonly displayLabel: string;
  readonly confidence: number;
  readonly threshold: number;
}

export const UNCERTAIN_LABEL = 'Tidak Yakin';

/**
 * Mengevaluasi apakah confidence prediksi teratas memenuhi ambang batas.
 * Jika di bawah ambang, mengembalikan label "Tidak Yakin" alih-alih memaksakan satu kelas.
 */
export function evaluatePredictionConfidence(
  prediction: Pick<PredictionResult, 'topClass' | 'confidence'>,
  threshold: number,
): EvaluatedPrediction {
  const safeThreshold = clampThreshold(threshold);
  const isUncertain = prediction.confidence < safeThreshold;

  return {
    isUncertain,
    displayLabel: isUncertain ? UNCERTAIN_LABEL : prediction.topClass,
    confidence: prediction.confidence,
    threshold: safeThreshold,
  };
}

export function clampThreshold(value: number): number {
  if (!Number.isFinite(value)) return 0.65;
  return Math.min(0.99, Math.max(0.1, value));
}
