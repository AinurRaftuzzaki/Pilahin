import type { HistoryItem } from '../storage/historyDb';

interface HistoryPanelProps {
  items: readonly HistoryItem[];
  onDeleteItem: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function HistoryPanel({
  items,
  onDeleteItem,
  onClearAll,
}: HistoryPanelProps) {
  return (
    <section
      id="panel-history"
      role="tabpanel"
      aria-labelledby="tab-history"
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Riwayat Prediksi
          </h2>
          <p className="text-xs text-slate-400">
            Disimpan secara lokal di IndexedDB perangkat Anda.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => void onClearAll()}
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition"
          >
            Hapus Semua
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          Belum ada riwayat prediksi. Unggah foto atau ambil foto dari kamera untuk
          menyimpan hasil ke riwayat.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3"
            >
              {item.thumbnailDataUrl ? (
                <img
                  src={item.thumbnailDataUrl}
                  alt={`Thumbnail hasil ${item.label}`}
                  className="h-14 w-14 shrink-0 rounded-lg object-cover bg-slate-950"
                />
              ) : (
                <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-800" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${getBadgeClass(item)}`}
                  >
                    {item.label}
                  </span>
                  <span className="text-sm font-bold tabular-nums text-slate-200">
                    {(item.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {DATE_FORMATTER.format(new Date(item.timestamp))}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void onDeleteItem(item.id)}
                aria-label={`Hapus riwayat ${item.label}`}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700 transition"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function getBadgeClass(item: HistoryItem): string {
  if (item.isUncertain) {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
  }
  if (item.label === 'Organik') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  }
  if (item.label === 'Anorganik') {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/40';
  }
  return 'bg-slate-800 text-slate-200 border-slate-700';
}
