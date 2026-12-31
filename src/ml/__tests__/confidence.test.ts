import { describe, expect, it } from 'vitest';
import {
  clampThreshold,
  evaluatePredictionConfidence,
  UNCERTAIN_LABEL,
} from '../confidence';

describe('evaluatePredictionConfidence', () => {
  it('returns topClass when confidence meets or exceeds threshold', () => {
    const result = evaluatePredictionConfidence(
      { topClass: 'Organik', confidence: 0.72 },
      0.65,
    );
    expect(result.isUncertain).toBe(false);
    expect(result.displayLabel).toBe('Organik');
  });

  it('returns "Tidak Yakin" when confidence is below threshold', () => {
    const result = evaluatePredictionConfidence(
      { topClass: 'Anorganik', confidence: 0.54 },
      0.65,
    );
    expect(result.isUncertain).toBe(true);
    expect(result.displayLabel).toBe(UNCERTAIN_LABEL);
  });

  it('treats exact threshold match as confident', () => {
    const result = evaluatePredictionConfidence(
      { topClass: 'Organik', confidence: 0.65 },
      0.65,
    );
    expect(result.isUncertain).toBe(false);
    expect(result.displayLabel).toBe('Organik');
  });
});

describe('clampThreshold', () => {
  it('clamps out-of-range values to [0.1, 0.99]', () => {
    expect(clampThreshold(0.01)).toBe(0.1);
    expect(clampThreshold(1.5)).toBe(0.99);
    expect(clampThreshold(Number.NaN)).toBe(0.65);
  });
});
