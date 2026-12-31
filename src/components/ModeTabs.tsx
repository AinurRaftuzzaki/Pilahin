import type { AppTab } from '../store/useAppStore';

interface ModeTabsProps {
  activeTab: AppTab;
  historyCount: number;
  onChange: (tab: AppTab) => void;
}

const TABS: readonly { id: AppTab; label: string }[] = [
  { id: 'camera', label: 'Kamera' },
  { id: 'upload', label: 'Unggah Foto' },
  { id: 'history', label: 'Riwayat' },
  { id: 'info', label: 'Info' },
];

export function ModeTabs({ activeTab, historyCount, onChange }: ModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Navigasi fitur Pilahin"
      className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1.5"
    >
      {TABS.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={`rounded-lg px-2 py-2 text-center text-xs sm:text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              selected
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
            }`}
          >
            <span>{tab.label}</span>
            {tab.id === 'history' && historyCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                {historyCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
