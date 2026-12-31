import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraError,
  captureVideoFrame,
  hasMultipleCameras,
  isCameraSupported,
  requestCameraStream,
  stopCameraStream,
  type CameraFacingMode,
} from '../camera/cameraService';
import { MODEL_CONFIG } from '../config/modelConfig';
import { evaluatePredictionConfidence } from '../ml/confidence';
import { predictImage } from '../ml/predictor';
import { RealtimeRunner } from '../ml/realtimeRunner';
import type { ModelStatus, PredictionResult } from '../ml/types';
import type { NewHistoryItem } from '../storage/historyDb';
import { createThumbnailDataUrl } from '../storage/thumbnail';
import { PredictionResultCard } from './PredictionResultCard';

interface CameraClassifierProps {
  modelStatus: ModelStatus;
  prediction: PredictionResult | null;
  fps: number;
  confidenceThreshold: number;
  onThresholdChange: (value: number) => void;
  onPrediction: (result: PredictionResult, fps?: number) => void;
  onSaveHistory: (item: NewHistoryItem) => Promise<void>;
  onSwitchToUpload: () => void;
}

type CameraUiState = 'prompt' | 'starting' | 'active' | 'error';

export function CameraClassifier({
  modelStatus,
  prediction,
  fps,
  confidenceThreshold,
  onThresholdChange,
  onPrediction,
  onSaveHistory,
  onSwitchToUpload,
}: CameraClassifierProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runnerRef = useRef<RealtimeRunner | null>(null);
  const mountedRef = useRef(true);

  const [cameraState, setCameraState] = useState<CameraUiState>('prompt');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment');
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);

  const stopAll = useCallback(() => {
    runnerRef.current?.stop();
    runnerRef.current = null;
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: CameraFacingMode) => {
      stopAll();
      setSnapshotUrl(null);
      setCameraError(null);
      setCameraState('starting');

      try {
        const stream = await requestCameraStream(mode);
        if (!mountedRef.current) {
          stopCameraStream(stream);
          return;
        }
        streamRef.current = stream;

        const multi = await hasMultipleCameras();
        setCanSwitchCamera(multi);
        setIsPaused(false);
        setCameraState('active');

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        const message =
          err instanceof CameraError
            ? err.message
            : 'Tidak dapat memulai kamera. Gunakan mode Unggah Foto.';
        setCameraError(message);
        setCameraState('error');
      }
    },
    [stopAll],
  );

  useEffect(() => {
    if (cameraState !== 'active' || modelStatus !== 'ready' || isPaused) {
      runnerRef.current?.stop();
      return;
    }

    const runner = new RealtimeRunner({
      getVideo: () => videoRef.current,
      onPrediction: (result, currentFps) => onPrediction(result, currentFps),
      onError: (err) => {
        stopAll();
        setCameraError(
          err instanceof Error
            ? `Inferensi gagal: ${err.message}`
            : 'Inferensi kamera gagal.',
        );
        setCameraState('error');
      },
      minIntervalMs: 200,
      config: MODEL_CONFIG,
    });

    runnerRef.current = runner;
    runner.start();

    return () => {
      runner.stop();
    };
  }, [cameraState, modelStatus, isPaused, onPrediction, stopAll]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopAll();
    };
  }, [stopAll]);

  const handleToggleCamera = () => {
    const nextMode: CameraFacingMode =
      facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    void startCamera(nextMode);
  };

  const handleCaptureSnapshot = async () => {
    const video = videoRef.current;
    if (!video || modelStatus !== 'ready') return;

    const { canvas, dataUrl } = captureVideoFrame(video);
    setIsPaused(true);
    setSnapshotUrl(dataUrl);

    try {
      const result = await predictImage(canvas, MODEL_CONFIG);
      onPrediction(result, 0);

      const evaluated = evaluatePredictionConfidence(result, confidenceThreshold);
      await onSaveHistory({
        thumbnailDataUrl: createThumbnailDataUrl(canvas),
        label: evaluated.displayLabel,
        isUncertain: evaluated.isUncertain,
        confidence: result.confidence,
        timestamp: result.timestamp,
      });
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Gagal memprediksi foto.',
      );
    }
  };

  const handleResumeLive = () => {
    setSnapshotUrl(null);
    setIsPaused(false);
  };

  const supported = isCameraSupported();

  return (
    <div
      id="panel-camera"
      role="tabpanel"
      aria-labelledby="tab-camera"
      className="space-y-4"
    >
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        {cameraState === 'prompt' && (
          <div className="p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-slate-100">
                Izin Kamera Diperlukan
              </h2>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-300">
                Pilahin membutuhkan akses kamera untuk mengklasifikasikan sampah
                secara langsung. Semua pemrosesan berjalan di perangkat Anda—video
                dan foto tidak diunggah ke server mana pun.
              </p>
            </div>
            {supported ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Aktifkan Kamera
                </button>
                <button
                  type="button"
                  onClick={onSwitchToUpload}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 transition"
                >
                  Unggah Foto Saja
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-amber-300">
                  Browser atau perangkat ini tidak mendukung akses kamera.
                </p>
                <button
                  type="button"
                  onClick={onSwitchToUpload}
                  className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
                >
                  Buka Mode Unggah Foto
                </button>
              </div>
            )}
          </div>
        )}

        {cameraState === 'starting' && (
          <div className="flex aspect-[4/3] items-center justify-center p-6 text-sm text-slate-300">
            Menyiapkan kamera ({facingMode === 'environment' ? 'belakang' : 'depan'})...
          </div>
        )}

        {cameraState === 'error' && (
          <div className="p-6 text-center space-y-4">
            <p className="text-sm font-semibold text-rose-300">
              Kamera Tidak Dapat Diakses
            </p>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-300">
              {cameraError}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="rounded-xl bg-slate-800 border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
              >
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={onSwitchToUpload}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Gunakan Unggah Foto
              </button>
            </div>
          </div>
        )}

        <div className={cameraState === 'active' ? 'relative' : 'hidden'}>
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full aspect-[4/3] object-cover bg-black ${
              snapshotUrl ? 'hidden' : 'block'
            }`}
          />

          {snapshotUrl && (
            <img
              src={snapshotUrl}
              alt="Cuplikan foto dari kamera"
              className="w-full aspect-[4/3] object-cover bg-black"
            />
          )}

          {cameraState === 'active' && (
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <span className="rounded-full bg-slate-950/75 backdrop-blur px-2.5 py-1 text-[11px] font-medium text-slate-200 border border-slate-700/70">
                {snapshotUrl ? 'Mode Foto' : isPaused ? 'Jeda' : 'Live'}
              </span>
              {!snapshotUrl && fps > 0 && (
                <span className="rounded-full bg-slate-950/75 backdrop-blur px-2.5 py-1 text-[11px] font-mono text-emerald-300 border border-slate-700/70">
                  {fps.toFixed(1)} FPS
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {cameraState === 'active' && (
        <div className="flex flex-wrap items-center gap-2">
          {!snapshotUrl ? (
            <>
              <button
                type="button"
                onClick={() => void handleCaptureSnapshot()}
                disabled={modelStatus !== 'ready'}
                className="flex-1 min-w-[140px] rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
              >
                Ambil Foto &amp; Simpan
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
              >
                {isPaused ? 'Lanjutkan' : 'Jeda'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleResumeLive}
              className="flex-1 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Kembali ke Live Kamera
            </button>
          )}

          {canSwitchCamera && (
            <button
              type="button"
              onClick={handleToggleCamera}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              Ganti Kamera ({facingMode === 'environment' ? 'Depan' : 'Belakang'})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              stopAll();
              setCameraState('prompt');
            }}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition"
          >
            Matikan
          </button>
        </div>
      )}

      <PredictionResultCard
        prediction={prediction}
        modelStatus={modelStatus}
        confidenceThreshold={confidenceThreshold}
        onThresholdChange={onThresholdChange}
        fps={fps}
        showFps={!snapshotUrl && !isPaused}
        emptyMessage={
          cameraState === 'active'
            ? 'Arahkan kamera ke objek sampah untuk melihat prediksi.'
            : 'Aktifkan kamera untuk mulai klasifikasi real-time.'
        }
      />
    </div>
  );
}
