import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaStatusBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  if (isOnline && !needRefresh && !offlineReady && !installPrompt) {
    return null;
  }

  return (
    <div className="space-y-2" aria-live="polite">
      {!isOnline && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
        >
          Mode offline aktif — aplikasi tetap berjalan menggunakan model yang
          sudah tersimpan di cache.
        </div>
      )}

      {needRefresh && (
        <div
          role="alert"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-3"
        >
          <span>Versi baru Pilahin tersedia.</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void updateServiceWorker(true)}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Perbarui Sekarang
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="rounded-lg border border-emerald-500/30 px-2.5 py-1.5 text-emerald-200 hover:bg-emerald-500/20 transition"
            >
              Nanti
            </button>
          </div>
        </div>
      )}

      {offlineReady && !needRefresh && (
        <div
          role="status"
          className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200 flex items-center justify-between gap-3"
        >
          <span>Aplikasi siap digunakan secara offline.</span>
          <button
            type="button"
            onClick={() => setOfflineReady(false)}
            className="text-sky-300 hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      {installPrompt && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-3">
          <span>Pasang Pilahin di perangkat Anda untuk akses cepat &amp; offline.</span>
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 transition"
          >
            Instal Aplikasi
          </button>
        </div>
      )}
    </div>
  );
}
