import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { MODEL_CONFIG } from '../config/modelConfig';
import { evaluatePredictionConfidence } from '../ml/confidence';
import { predictImage } from '../ml/predictor';
import type { ModelStatus, PredictionResult } from '../ml/types';
import type { NewHistoryItem } from '../storage/historyDb';
import { createThumbnailDataUrl } from '../storage/thumbnail';
import { PredictionResultCard } from './PredictionResultCard';

interface UploadClassifierProps {
  modelStatus: ModelStatus;
  prediction: PredictionResult | null;
  confidenceThreshold: number;
  onThresholdChange: (value: number) => void;
  onPrediction: (result: PredictionResult) => void;
  onSaveHistory: (item: NewHistoryItem) => Promise<void>;
  onClearPrediction: () => void;
}

export function UploadClassifier({
  modelStatus,
  prediction,
  confidenceThreshold,
  onThresholdChange,
  onPrediction,
  onSaveHistory,
  onClearPrediction,
}: UploadClassifierProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastPredictedUrlRef = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (
      modelStatus !== 'ready' ||
      !previewUrl ||
      lastPredictedUrlRef.current === previewUrl
    ) {
      return;
    }

    let cancelled = false;
    lastPredictedUrlRef.current = previewUrl;
    setIsProcessing(true);

    void (async () => {
      try {
        const img = await loadImageElement(previewUrl);
        if (cancelled) return;
        const result = await predictImage(img, MODEL_CONFIG);
        if (cancelled) return;
        onPrediction(result);

        const evaluated = evaluatePredictionConfidence(result, confidenceThreshold);
        await onSaveHistory({
          thumbnailDataUrl: createThumbnailDataUrl(img),
          label: evaluated.displayLabel,
          isUncertain: evaluated.isUncertain,
          confidence: result.confidence,
          timestamp: result.timestamp,
        });
      } catch (err) {
        if (!cancelled) {
          lastPredictedUrlRef.current = null;
          setUploadError(
            err instanceof Error
              ? err.message
              : 'Gagal memproses gambar untuk prediksi.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsProcessing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    modelStatus,
    previewUrl,
    confidenceThreshold,
    onPrediction,
    onSaveHistory,
  ]);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('File harus berupa gambar (JPG, PNG, WebP, dll).');
      return;
    }

    setUploadError(null);
    lastPredictedUrlRef.current = null;
    onClearPrediction();

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <div
      id="panel-upload"
      role="tabpanel"
      aria-labelledby="tab-upload"
      className="space-y-4"
    >
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-emerald-400 bg-emerald-500/10'
            : 'border-slate-700 bg-slate-900/60 hover:border-slate-600'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Pilih file foto sampah"
        />

        {previewUrl ? (
          <div className="space-y-4">
            <img
              src={previewUrl}
              alt="Pratinjau foto sampah yang diunggah"
              className="mx-auto max-h-72 rounded-xl object-contain bg-black/40"
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Pilih Foto Lain
              </button>
              <button
                type="button"
                onClick={() => {
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                  setUploadError(null);
                  onClearPrediction();
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 transition"
              >
                Hapus
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 py-4">
            <p className="text-sm font-medium text-slate-200">
              Seret foto sampah ke sini, atau pilih dari perangkat
            </p>
            <p className="text-xs text-slate-400">
              Format yang didukung: JPG, PNG, WebP. Diproses langsung di perangkat Anda.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Pilih / Ambil Foto
            </button>
          </div>
        )}
      </div>

      {uploadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          {uploadError}
        </div>
      )}

      {isProcessing && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
          Menganalisis foto di browser...
        </div>
      )}

      {!isProcessing && (
        <PredictionResultCard
          prediction={prediction}
          modelStatus={modelStatus}
          confidenceThreshold={confidenceThreshold}
          onThresholdChange={onThresholdChange}
          emptyMessage="Pilih atau ambil foto sampah untuk melihat hasil klasifikasi."
        />
      )}
    </div>
  );
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    img.src = src;
  });
}
