import { ArrowLeftRight, FolderUp, RefreshCw } from 'lucide-react';
import { CountryDossier, SECTORS, SectorName } from '../lib/types';
import { CountryDropdown } from './CountryDropdown';
import { PWAInstallButton } from './PWAControls';
import { BTN_SECONDARY, BTN_SOFT_EMERALD } from './uiButton';

interface RouteControlBarProps {
  dossiers: CountryDossier[];
  homeId: string;
  targetId: string;
  sector: SectorName;
  onHomeChange: (id: string) => void;
  onTargetChange: (id: string) => void;
  onSwapCountries: () => void;
  onSectorChange: (sector: SectorName) => void;
  onOpenImport: () => void;
  onRefreshDisk: () => void;
  isRefreshing: boolean;
}

export function RouteControlBar({
  dossiers,
  homeId,
  targetId,
  sector,
  onHomeChange,
  onTargetChange,
  onSwapCountries,
  onSectorChange,
  onOpenImport,
  onRefreshDisk,
  isRefreshing,
}: RouteControlBarProps) {
  return (
    <section
      aria-label="Route and sector configuration"
      className="no-print bg-white border border-slate-200 rounded-xl p-4 sm:p-5 md:p-6 space-y-4 sm:space-y-5 overflow-visible"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end flex-1 max-w-2xl">
          <CountryDropdown
            id="home-country-select"
            label="Home country (operating base)"
            value={homeId}
            dossiers={dossiers}
            onChange={onHomeChange}
            accent="home"
          />

          <button
            type="button"
            onClick={onSwapCountries}
            aria-label="Swap home and target countries"
            title="Swap home and target countries"
            className="h-10 sm:h-11 px-3 inline-flex items-center justify-center gap-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Swap home &amp; target</span>
          </button>

          <CountryDropdown
            id="target-country-select"
            label="Target country (expansion market)"
            value={targetId}
            dossiers={dossiers}
            onChange={onTargetChange}
            accent="target"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefreshDisk}
            disabled={isRefreshing}
            className={`${BTN_SECONDARY} w-full sm:w-auto`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Reload Disk ({dossiers.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className={`${BTN_SOFT_EMERALD} w-full sm:w-auto`}
          >
            <FolderUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load .md Dossiers</span>
          </button>

          <PWAInstallButton className="col-span-2 sm:col-span-1 w-full sm:w-auto" />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-slate-600">
            Startup sector (parsed from Section 4 of each dossier)
          </span>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {dossiers.length} country {dossiers.length === 1 ? 'dossier' : 'dossiers'} loaded
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Startup sector"
          className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto sm:flex-wrap"
        >
          {SECTORS.map((item) => {
            const active = item === sector;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSectorChange(item)}
                className={`min-h-[36px] sm:min-h-[32px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
