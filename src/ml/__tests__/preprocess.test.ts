import * as tf from '@tensorflow/tfjs';
import { beforeAll, describe, expect, it } from 'vitest';
import { MODEL_CONFIG } from '../../config/modelConfig';
import { predictImage } from '../predictor';
import {
  formatPredictions,
  normalizePixels,
  preprocessImage,
} from '../preprocess';

beforeAll(async () => {
  await tf.setBackend('cpu');
  await tf.ready();
});

describe('normalizePixels', () => {
  it('normalizes [0, 255] to [-1, 1] for minus-one-to-one mode', () => {
    const input = tf.tensor1d([0, 127.5, 255]);
    const out = normalizePixels(input, 'minus-one-to-one');
    const values = Array.from(out.dataSync());
    input.dispose();
    out.dispose();

    expect(values[0]).toBeCloseTo(-1, 5);
    expect(values[1]).toBeCloseTo(0, 5);
    expect(values[2]).toBeCloseTo(1, 5);
  });

  it('normalizes [0, 255] to [0, 1] for zero-to-one mode', () => {
    const input = tf.tensor1d([0, 127.5, 255]);
    const out = normalizePixels(input, 'zero-to-one');
    const values = Array.from(out.dataSync());
    input.dispose();
    out.dispose();

    expect(values[0]).toBeCloseTo(0, 5);
    expect(values[1]).toBeCloseTo(0.5, 5);
    expect(values[2]).toBeCloseTo(1, 5);
  });

  it('keeps [0, 255] range as float32 for none mode', () => {
    const input = tf.tensor1d([0, 128, 255], 'int32');
    const out = normalizePixels(input, 'none');
    const values = Array.from(out.dataSync());
    expect(out.dtype).toBe('float32');
    input.dispose();
    out.dispose();

    expect(values).toEqual([0, 128, 255]);
  });
});

describe('preprocessImage', () => {
  it('resizes arbitrary 3D image tensor to [1, H, W, 3] and normalizes without leaking tensors', () => {
    const raw = tf.fill([40, 60, 3], 255, 'int32') as tf.Tensor3D;
    const tensorsBefore = tf.memory().numTensors;

    const batch = preprocessImage(raw, MODEL_CONFIG);

    expect(batch.shape).toEqual([
      1,
      MODEL_CONFIG.inputSize.height,
      MODEL_CONFIG.inputSize.width,
      3,
    ]);
    expect(batch.dtype).toBe('float32');

    // Only 1 new tensor (the returned batch) should remain allocated
    expect(tf.memory().numTensors - tensorsBefore).toBe(1);

    const data = batch.dataSync();
    expect(data[0]).toBeCloseTo(1, 5);

    raw.dispose();
    batch.dispose();
  });
});

describe('formatPredictions', () => {
  it('maps softmax probabilities to sorted class scores', () => {
    const result = formatPredictions([0.2, 0.8], ['Organik', 'Anorganik']);
    expect(result.topClass).toBe('Anorganik');
    expect(result.confidence).toBeCloseTo(0.8, 5);
    expect(result.scores).toEqual([
      { className: 'Anorganik', probability: 0.8 },
      { className: 'Organik', probability: 0.2 },
    ]);
  });

  it('supports binary sigmoid single-output for 2 classes', () => {
    const result = formatPredictions([0.15], ['Organik', 'Anorganik']);
    expect(result.topClass).toBe('Organik');
    expect(result.confidence).toBeCloseTo(0.85, 5);
    expect(result.scores[0]?.className).toBe('Organik');
    expect(result.scores[1]?.className).toBe('Anorganik');
    expect(result.scores[1]?.probability).toBeCloseTo(0.15, 5);
  });

  it('throws when output length does not match class count', () => {
    expect(() =>
      formatPredictions([0.3, 0.3, 0.4], ['Organik', 'Anorganik']),
    ).toThrow(/tidak cocok/);
  });
});

describe('predictImage', () => {
  it('runs inference and disposes all intermediate and output tensors', async () => {
    const mockModel = tf.sequential({
      layers: [
        tf.layers.flatten({ inputShape: [224, 224, 3] }),
        tf.layers.dense({ units: 2, activation: 'softmax' }),
      ],
    });

    const input = tf.zeros([100, 100, 3], 'int32') as tf.Tensor3D;
    const tensorsBefore = tf.memory().numTensors;

    const result = await predictImage(input, MODEL_CONFIG, mockModel);

    expect(tf.memory().numTensors).toBe(tensorsBefore);
    expect(MODEL_CONFIG.classes).toContain(result.topClass);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
    expect(result.scores).toHaveLength(2);
    expect(result.scores[0]!.probability + result.scores[1]!.probability).toBeCloseTo(
      1,
      4,
    );

    input.dispose();
    mockModel.dispose();
  });
});
