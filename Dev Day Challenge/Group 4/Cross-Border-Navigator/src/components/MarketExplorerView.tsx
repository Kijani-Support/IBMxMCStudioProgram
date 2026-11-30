import { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import {
  BENCHMARK_CORRIDORS,
  BenchmarkCorridor,
  screenTargetMarkets,
} from '../lib/marketComparison';
import { CountryDossier, LaunchBrief, SectorName, SourceRef } from '../lib/types';
import { MarketScreenerSection, ScreenerFilter, SortKey } from './MarketScreenerSection';
import { PinnedMarketsMatrix } from './PinnedMarketsMatrix';
import { TaxImpactSimulator } from './TaxImpactSimulator';

interface MarketExplorerViewProps {
  brief: LaunchBrief;
  dossiers: CountryDossier[];
  onSelectCorridor: (homeId: string, targetId: string, sector: SectorName) => void;
  onSelectTarget: (targetId: string) => void;
  onInspectSource: (source: SourceRef) => void;
}

export function MarketExplorerView({
  brief,
  dossiers,
  onSelectCorridor,
  onSelectTarget,
  onInspectSource,
}: MarketExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ScreenerFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('fit');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => [brief.target.id]);

  const screened = useMemo(
    () => screenTargetMarkets(brief.home, dossiers, brief.sector),
    [brief.home, dossiers, brief.sector],
  );

  const availableDossierIds = useMemo(() => new Set(dossiers.map((d) => d.id)), [dossiers]);

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = screened.filter((row) => {
      if (filter === 'shared-bloc' && row.sharedSubBlocs.length === 0) return false;
      if (filter === 'same-lang' && row.languageMatch === 'shift') return false;
      if (filter === 'lower-cit' && (row.citDeltaPp === null || row.citDeltaPp > 0)) return false;
      if (filter === 'low-risk' && row.criticalFlags > 0) return false;

      if (!q) return true;
      return (
        row.dossier.countryName.toLowerCase().includes(q) ||
        row.dossier.overview.capital.value.toLowerCase().includes(q) ||
        row.dossier.overview.regionalBlocs.value.some((b) => b.toLowerCase().includes(q)) ||
        row.centralBank.toLowerCase().includes(q) ||
        row.sectorRegulator.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'cit') {
        return (a.citRate ?? 999) - (b.citRate ?? 999) || b.fitScore - a.fitScore;
      }
      if (sortBy === 'vat') {
        return (a.vatRate ?? 999) - (b.vatRate ?? 999) || b.fitScore - a.fitScore;
      }
      if (sortBy === 'name') {
        return a.dossier.countryName.localeCompare(b.dossier.countryName);
      }
      return b.fitScore - a.fitScore || a.dossier.countryName.localeCompare(b.dossier.countryName);
    });
  }, [screened, filter, query, sortBy]);

  const pinnedRows = useMemo(
    () => screened.filter((r) => pinnedIds.includes(r.dossier.id)),
    [screened, pinnedIds],
  );

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const applyBenchmark = (corridor: BenchmarkCorridor) => {
    onSelectCorridor(corridor.homeId, corridor.targetId, corridor.sector);
    setPinnedIds([corridor.targetId]);
  };

  return (
    <div className="space-y-8">
      {/* 1. Benchmark Corridors */}
      <section
        aria-labelledby="heading-benchmark-corridors"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-benchmark-corridors" className="text-base font-semibold text-slate-900">
              Quick Benchmark Corridors Across African Blocs
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            1-click corridor switch to test regional &amp; sector edge cases
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BENCHMARK_CORRIDORS.filter(
            (c) => availableDossierIds.has(c.homeId) && availableDossierIds.has(c.targetId),
          ).map((corridor) => {
            const isActive =
              brief.home.id === corridor.homeId &&
              brief.target.id === corridor.targetId &&
              brief.sector === corridor.sector;

            const homeName =
              dossiers.find((d) => d.id === corridor.homeId)?.countryName || corridor.homeId;
            const targetName =
              dossiers.find((d) => d.id === corridor.targetId)?.countryName || corridor.targetId;

            return (
              <button
                key={corridor.id}
                type="button"
                onClick={() => applyBenchmark(corridor)}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1.5 ${
                  isActive
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-900 truncate">{corridor.sector}</span>
                  <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                    {corridor.groupLabel}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {homeName} → {targetName}
                </p>
                <p className="text-xs text-slate-600 line-clamp-1">{corridor.blocAngle}</p>
              </button>
            );
          })}
        </div>
      </section>

      <TaxImpactSimulator brief={brief} onInspectSource={onInspectSource} />

      <PinnedMarketsMatrix
        brief={brief}
        pinnedRows={pinnedRows}
        onTogglePin={togglePin}
        onSelectTarget={onSelectTarget}
      />

      <MarketScreenerSection
        brief={brief}
        totalCount={screened.length}
        visibleRows={visibleRows}
        pinnedIds={pinnedIds}
        query={query}
        filter={filter}
        sortBy={sortBy}
        onQueryChange={setQuery}
        onFilterChange={setFilter}
        onSortChange={setSortBy}
        onTogglePin={togglePin}
        onSelectTarget={onSelectTarget}
      />
    </div>
  );
}
