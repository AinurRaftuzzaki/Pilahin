import { describe, expect, it } from 'vitest';
import { computeSmoothedFps } from '../realtimeRunner';

describe('computeSmoothedFps', () => {
  it('computes initial FPS directly when previous FPS is 0', () => {
    expect(computeSmoothedFps(0, 200)).toBe(5);
  });

  it('smooths subsequent FPS values using EMA', () => {
    // prev = 10, instant = 1000 / 200 = 5 -> 10 * 0.7 + 5 * 0.3 = 8.5
    expect(computeSmoothedFps(10, 200)).toBe(8.5);
  });

  it('ignores non-positive or non-finite deltaMs', () => {
    expect(computeSmoothedFps(7.5, 0)).toBe(7.5);
    expect(computeSmoothedFps(7.5, -10)).toBe(7.5);
    expect(computeSmoothedFps(7.5, Number.NaN)).toBe(7.5);
  });
});
