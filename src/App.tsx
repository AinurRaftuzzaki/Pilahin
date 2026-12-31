import { useEffect } from 'react';
import { MODEL_CONFIG } from './config/modelConfig';
import { useAppStore } from './store/useAppStore';

export function App() {
  const { modelStatus, backend, errorMessage, initializeModel } = useAppStore();

  useEffect(() => {
    void initializeModel();
  }, [initializeModel]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 px-4 py-4">
        <div className="mx-auto max-w-3xl flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-emerald-400">
              Pilahin
            </h1>
            <p className="text-xs text-slate-400">
              Klasifikasi Sampah Organik &amp; Anorganik di Browser
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
            Backend: {backend ?? 'memeriksa...'}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 space-y-6">
        <section
          aria-labelledby="status-heading"
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 id="status-heading" className="text-sm font-semibold text-slate-200">
              Status Model
            </h2>
            <StatusBadge status={modelStatus} />
          </div>

          {modelStatus === 'loading' && (
            <p className="text-sm text-slate-300">
              Menginisialisasi TensorFlow.js dan memuat model dari{' '}
              <code className="text-emerald-300">{MODEL_CONFIG.modelPath}</code>...
            </p>
          )}

          {modelStatus === 'ready' && (
            <p className="text-sm text-emerald-300">
              Model siap digunakan ({MODEL_CONFIG.classes.join(', ')} — input{' '}
              {MODEL_CONFIG.inputSize.width}×{MODEL_CONFIG.inputSize.height}).
            </p>
          )}

          {(modelStatus === 'unavailable' || modelStatus === 'error') && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200 space-y-2">
              <p className="font-medium">Model belum tersedia</p>
              <p className="text-amber-100/90">{errorMessage}</p>
              <button
                type="button"
                onClick={() => void initializeModel()}
                className="mt-1 inline-flex items-center rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/30 transition"
              >
                Coba Muat Ulang
              </button>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-400 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-950/60 p-2.5">
              <dt>Ukuran Input</dt>
              <dd className="mt-0.5 font-mono text-slate-200">
                {MODEL_CONFIG.inputSize.width}×{MODEL_CONFIG.inputSize.height}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-2.5">
              <dt>Normalisasi</dt>
              <dd className="mt-0.5 font-mono text-slate-200">
                {MODEL_CONFIG.normalization}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-2.5 col-span-2 sm:col-span-1">
              <dt>Kelas</dt>
              <dd className="mt-0.5 font-mono text-slate-200">
                {MODEL_CONFIG.classes.join(', ')}
              </dd>
            </div>
          </dl>
        </section>

        <p className="text-center text-xs text-slate-400">
          Semua pemrosesan terjadi di perangkat Anda. Foto tidak diunggah ke mana pun.
        </p>
      </main>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ready: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    loading: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    unavailable: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    error: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    idle: 'bg-slate-800 text-slate-300 border-slate-700',
  };

  const labels: Record<string, string> = {
    ready: 'Siap',
    loading: 'Memuat',
    unavailable: 'Belum Tersedia',
    error: 'Gagal',
    idle: 'Menunggu',
  };

  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? styles.idle}`}
    >
      {labels[status] ?? status}
    </span>
  );
}

export default App;
