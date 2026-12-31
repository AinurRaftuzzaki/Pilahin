import { evaluatePredictionConfidence } from '../ml/confidence';
import type { ModelStatus, PredictionResult } from '../ml/types';

interface PredictionResultCardProps {
  prediction: PredictionResult | null;
  modelStatus: ModelStatus;
  confidenceThreshold: number;
  onThresholdChange?: (value: number) => void;
  fps?: number;
  showFps?: boolean;
  emptyMessage?: string;
}

const CLASS_STYLES: Record<
  string,
  { badge: string; bar: string; hint: string }
> = {
  Organik: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    bar: 'bg-emerald-500',
    hint: 'Sampah mudah terurai (sisa makanan, daun, kulit buah).',
  },
  Anorganik: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    bar: 'bg-sky-500',
    hint: 'Sampah sulit terurai (plastik, kaleng, kaca, kemasan).',
  },
};

const UNCERTAIN_STYLE = {
  badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  bar: 'bg-amber-400',
  hint: 'Confidence di bawah ambang batas. Dekatkan objek, perbaiki pencahayaan, atau arahkan ulang.',
};

const DEFAULT_CLASS_STYLE = {
  badge: 'bg-slate-800 text-slate-200 border-slate-700',
  bar: 'bg-slate-400',
  hint: 'Hasil klasifikasi berdasarkan skor tertinggi model.',
};

export function PredictionResultCard({
  prediction,
  modelStatus,
  confidenceThreshold,
  onThresholdChange,
  fps = 0,
  showFps = false,
  emptyMessage = 'Belum ada hasil prediksi.',
}: PredictionResultCardProps) {
  if (modelStatus !== 'ready') {
    return (
      <section
        aria-live="polite"
        className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400"
      >
        Prediksi belum dapat dijalankan karena model belum siap.
      </section>
    );
  }

  if (!prediction) {
    return (
      <section
        aria-live="polite"
        className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400"
      >
        {emptyMessage}
      </section>
    );
  }

  const evaluated = evaluatePredictionConfidence(prediction, confidenceThreshold);
  const style = evaluated.isUncertain
    ? UNCERTAIN_STYLE
    : (CLASS_STYLES[evaluated.displayLabel] ?? DEFAULT_CLASS_STYLE);

  const confidencePct = (prediction.confidence * 100).toFixed(1);
  const thresholdPct = Math.round(evaluated.threshold * 100);

  return (
    <section
      aria-live="polite"
      aria-label="Hasil klasifikasi"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-400">
            {evaluated.isUncertain ? 'Status Prediksi' : 'Prediksi Teratas'}
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <span
              className={`inline-flex items-center rounded-lg border px-3 py-1 text-base font-bold ${style.badge}`}
            >
              {evaluated.displayLabel}
            </span>
            <span className="text-2xl font-bold tabular-nums text-slate-100">
              {confidencePct}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">{style.hint}</p>
        </div>

        <div className="flex flex-col items-end gap-1 text-xs text-slate-400 tabular-nums">
          <span>Inferensi: {prediction.inferenceTimeMs} ms</span>
          {showFps && fps > 0 && <span>Kecepatan: {fps.toFixed(1)} FPS</span>}
          <span>Ambang: {thresholdPct}%</span>
        </div>
      </div>

      {onThresholdChange && (
        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <label htmlFor="confidence-threshold">
              Ambang Confidence Minimum
            </label>
            <span className="font-mono tabular-nums text-emerald-300">
              {thresholdPct}%
            </span>
          </div>
          <input
            id="confidence-threshold"
            type="range"
            min={50}
            max={95}
            step={5}
            value={thresholdPct}
            onChange={(e) => onThresholdChange(Number(e.target.value) / 100)}
            className="w-full accent-emerald-500 cursor-pointer"
          />
        </div>
      )}

      <div className="space-y-2.5 pt-1 border-t border-slate-800/80">
        <p className="text-xs font-medium text-slate-300">
          Probabilitas per Kelas
        </p>
        {prediction.scores.map((score) => {
          const pct = Math.round(score.probability * 1000) / 10;
          const barColor =
            (CLASS_STYLES[score.className] ?? DEFAULT_CLASS_STYLE).bar;
          return (
            <div key={score.className} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">
                  {score.className}
                </span>
                <span className="tabular-nums text-slate-300">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`Probabilitas ${score.className}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(pct)}
                className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
              >
                <div
                  className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
