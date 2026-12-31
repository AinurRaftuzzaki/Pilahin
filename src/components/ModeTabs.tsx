import type { AppMode } from '../store/useAppStore';

interface ModeTabsProps {
  activeMode: AppMode;
  onChange: (mode: AppMode) => void;
}

const TABS: readonly { id: AppMode; label: string; description: string }[] = [
  {
    id: 'camera',
    label: 'Kamera Real-time',
    description: 'Prediksi langsung lewat kamera',
  },
  {
    id: 'upload',
    label: 'Unggah Foto',
    description: 'Pilih atau ambil satu foto',
  },
];

export function ModeTabs({ activeMode, onChange }: ModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Mode klasifikasi sampah"
      className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-1.5"
    >
      {TABS.map((tab) => {
        const selected = activeMode === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={`rounded-lg px-3 py-2.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              selected
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
            }`}
          >
            <div className="text-sm font-semibold">{tab.label}</div>
            <div className="text-[11px] text-slate-400">{tab.description}</div>
          </button>
        );
      })}
    </div>
  );
}
