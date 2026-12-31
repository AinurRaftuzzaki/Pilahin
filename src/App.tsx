import { lazy, Suspense, useEffect } from 'react';
import { CameraClassifier } from './components/CameraClassifier';
import { ModeTabs } from './components/ModeTabs';
import { PwaStatusBanner } from './components/PwaStatusBanner';
import { UploadClassifier } from './components/UploadClassifier';
import { MODEL_CONFIG } from './config/modelConfig';
import { useAppStore } from './store/useAppStore';

const HistoryPanel = lazy(() =>
  import('./components/HistoryPanel').then((m) => ({ default: m.HistoryPanel })),
);
const InfoPage = lazy(() =>
  import('./components/InfoPage').then((m) => ({ default: m.InfoPage })),
);

export function App() {
  const {
    modelStatus,
    backend,
    errorMessage,
    activeTab,
    latestPrediction,
    inferenceFps,
    confidenceThreshold,
    history,
    initializeModel,
    loadHistory,
    setActiveTab,
    setPrediction,
    clearPrediction,
    setConfidenceThreshold,
    saveToHistory,
    removeHistoryItem,
    clearAllHistory,
  } = useAppStore();

  useEffect(() => {
    void initializeModel();
    void loadHistory();
  }, [initializeModel, loadHistory]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-slate-950"
      >
        Lewati ke konten utama
      </a>

      <header className="border-b border-slate-800 px-4 py-3.5">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-emerald-400">
              Pilahin
            </h1>
            <p className="text-xs text-slate-400">
              Klasifikasi Sampah Organik &amp; Anorganik di Browser
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={modelStatus} />
            <span className="hidden sm:inline-block rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-300">
              {backend ?? '...'}
            </span>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 space-y-4"
      >
        <PwaStatusBanner />

        {modelStatus === 'loading' && (
          <div
            role="status"
            className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200"
          >
            Memuat model dari <code>{MODEL_CONFIG.modelPath}</code>...
          </div>
        )}

        {(modelStatus === 'unavailable' || modelStatus === 'error') &&
          (activeTab === 'camera' || activeTab === 'upload') && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="font-semibold">Model belum tersedia</p>
                <p className="text-amber-100/90">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => void initializeModel()}
                className="min-h-[36px] rounded-lg bg-amber-500/20 px-3 py-1.5 font-medium text-amber-200 hover:bg-amber-500/30 transition"
              >
                Muat Ulang
              </button>
            </div>
          )}

        <ModeTabs
          activeTab={activeTab}
          historyCount={history.length}
          onChange={setActiveTab}
        />

        {activeTab === 'camera' && (
          <CameraClassifier
            modelStatus={modelStatus}
            prediction={latestPrediction}
            fps={inferenceFps}
            confidenceThreshold={confidenceThreshold}
            onThresholdChange={setConfidenceThreshold}
            onPrediction={setPrediction}
            onSaveHistory={saveToHistory}
            onSwitchToUpload={() => setActiveTab('upload')}
          />
        )}

        {activeTab === 'upload' && (
          <UploadClassifier
            modelStatus={modelStatus}
            prediction={latestPrediction}
            confidenceThreshold={confidenceThreshold}
            onThresholdChange={setConfidenceThreshold}
            onPrediction={(result) => setPrediction(result, 0)}
            onSaveHistory={saveToHistory}
            onClearPrediction={clearPrediction}
          />
        )}

        {activeTab === 'history' && (
          <Suspense fallback={<TabFallback />}>
            <HistoryPanel
              items={history}
              onDeleteItem={removeHistoryItem}
              onClearAll={clearAllHistory}
            />
          </Suspense>
        )}

        {activeTab === 'info' && (
          <Suspense fallback={<TabFallback />}>
            <InfoPage backend={backend} />
          </Suspense>
        )}

        <p className="pt-2 text-center text-xs text-slate-400">
          Semua pemrosesan terjadi di perangkat Anda. Foto tidak diunggah ke mana pun.
        </p>
      </main>
    </div>
  );
}

function TabFallback() {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
      Memuat tampilan...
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
    ready: 'Model Siap',
    loading: 'Memuat...',
    unavailable: 'Model Belum Ada',
    error: 'Model Gagal',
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
