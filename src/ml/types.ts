export type BackendName = 'webgl' | 'wasm' | 'cpu';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'unavailable' | 'error';

export interface ClassScore {
  readonly className: string;
  readonly probability: number;
}

export interface PredictionResult {
  readonly topClass: string;
  readonly confidence: number;
  readonly scores: readonly ClassScore[];
  readonly inferenceTimeMs: number;
  readonly timestamp: number;
}

export type ImageSource =
  | HTMLImageElement
  | HTMLVideoElement
  | HTMLCanvasElement
  | ImageData;

export class ModelLoadError extends Error {
  readonly code: 'NOT_FOUND' | 'INVALID_MODEL' | 'BACKEND_FAILED' | 'UNKNOWN';
  readonly cause?: unknown;

  constructor(
    message: string,
    code: 'NOT_FOUND' | 'INVALID_MODEL' | 'BACKEND_FAILED' | 'UNKNOWN',
    cause?: unknown,
  ) {
    super(message);
    this.name = 'ModelLoadError';
    this.code = code;
    this.cause = cause;
  }
}
