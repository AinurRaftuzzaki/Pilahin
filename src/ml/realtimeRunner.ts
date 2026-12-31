import { MODEL_CONFIG, type ModelConfig } from '../config/modelConfig';
import { predictImage } from './predictor';
import type { PredictionResult } from './types';

export interface RealtimeRunnerOptions {
  getVideo: () => HTMLVideoElement | null;
  onPrediction: (result: PredictionResult, fps: number) => void;
  onError: (err: unknown) => void;
  minIntervalMs?: number;
  config?: ModelConfig;
}

/**
 * Menghitung FPS inferensi dengan exponential moving average agar stabil dibaca.
 */
export function computeSmoothedFps(prevFps: number, deltaMs: number): number {
  if (deltaMs <= 0 || !Number.isFinite(deltaMs)) return prevFps;
  const instantFps = 1000 / deltaMs;
  if (prevFps <= 0) return Number(instantFps.toFixed(1));
  const smoothed = prevFps * 0.7 + instantFps * 0.3;
  return Number(smoothed.toFixed(1));
}

export class RealtimeRunner {
  private rafId: number | null = null;
  private active = false;
  private isPredicting = false;
  private lastStartMs = 0;
  private lastCompleteMs = 0;
  private fps = 0;

  private readonly minIntervalMs: number;
  private readonly config: ModelConfig;
  private readonly options: RealtimeRunnerOptions;

  constructor(options: RealtimeRunnerOptions) {
    this.options = options;
    this.minIntervalMs = options.minIntervalMs ?? 200;
    this.config = options.config ?? MODEL_CONFIG;
  }

  start(): void {
    if (this.active) return;
    this.active = true;
    this.lastStartMs = 0;
    this.lastCompleteMs = 0;
    this.fps = 0;
    this.scheduleNext();
  }

  stop(): void {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  isActive(): boolean {
    return this.active;
  }

  private scheduleNext(): void {
    if (!this.active) return;
    this.rafId = requestAnimationFrame((now) => {
      void this.tick(now);
    });
  }

  private async tick(now: number): Promise<void> {
    if (!this.active) return;

    const elapsed = now - this.lastStartMs;
    const video = this.options.getVideo();

    if (
      !this.isPredicting &&
      elapsed >= this.minIntervalMs &&
      video &&
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      this.isPredicting = true;
      this.lastStartMs = now;

      try {
        const result = await predictImage(video, this.config);
        if (!this.active) return;

        const completeNow = performance.now();
        if (this.lastCompleteMs > 0) {
          this.fps = computeSmoothedFps(this.fps, completeNow - this.lastCompleteMs);
        } else if (result.inferenceTimeMs > 0) {
          this.fps = computeSmoothedFps(0, Math.max(result.inferenceTimeMs, this.minIntervalMs));
        }
        this.lastCompleteMs = completeNow;

        this.options.onPrediction(result, this.fps);
      } catch (err) {
        if (this.active) {
          this.options.onError(err);
          this.stop();
          return;
        }
      } finally {
        this.isPredicting = false;
      }
    }

    this.scheduleNext();
  }
}
