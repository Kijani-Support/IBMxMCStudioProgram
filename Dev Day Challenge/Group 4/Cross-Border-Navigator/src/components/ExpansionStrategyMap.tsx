import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Globe2,
} from 'lucide-react';
import { buildCorridorStrategy } from '../lib/strategyMap';
import { CountryDossier, LaunchBrief, SourceRef } from '../lib/types';
import { AfricaGeoMapCard, MapMode } from './AfricaGeoMapCard';
import { SourceTag } from './SourceTag';
import { BTN_FILTER } from './uiButton';

interface ExpansionStrategyMapProps {
  brief: LaunchBrief;
  dossiers: CountryDossier[];
  onSelectHome: (homeId: string) => void;
  onSelectTarget: (targetId: string) => void;
  onInspectSource: (source: SourceRef) => void;
}

export function ExpansionStrategyMap({
  brief,
  dossiers,
  onSelectHome,
  onSelectTarget,
  onInspectSource,
}: ExpansionStrategyMapProps) {
  const [mapMode, setMapMode] = useState<MapMode>('blocs');
  const [activeBlocFilter, setActiveBlocFilter] = useState<string>('corridor');
  const [inspectedCountryId, setInspectedCountryId] = useState<string>(brief.target.id);

  const strategy = useMemo(
    () => buildCorridorStrategy(brief, dossiers, brief.sector),
    [brief, dossiers],
  );

  useEffect(() => {
    setInspectedCountryId(brief.target.id);
    setActiveBlocFilter('corridor');
  }, [brief.home.id, brief.target.id]);

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="heading-strategy-map"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
              <h2 id="heading-strategy-map" className="text-base font-semibold text-slate-900">
                Expansion Strategy Map — {brief.home.countryName} → {brief.target.countryName} ({brief.sector})
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              Interactive D3 geographic view highlighting shared regional trade blocs and ease-of-market-entry alignment across all {dossiers.length} loaded African dossiers
            </p>
          </div>

          <div
            role="group"
            aria-label="Map overlay mode"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start xl:self-auto max-w-full overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setMapMode('blocs')}
              className={`min-h-[34px] sm:min-h-[30px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                mapMode === 'blocs'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Shared Regional Blocs
            </button>
            <button
              type="button"
              onClick={() => setMapMode('ease')}
              className={`min-h-[34px] sm:min-h-[30px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                mapMode === 'ease'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ease-of-Entry Heatmap
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200 overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap shrink-0">
            Highlight bloc:
          </span>
          <button
            type="button"
            onClick={() => {
              setMapMode('blocs');
              setActiveBlocFilter('corridor');
            }}
            className={`${BTN_FILTER} ${
              mapMode === 'blocs' && activeBlocFilter === 'corridor'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-900'
            }`}
          >
            Corridor Shared ({strategy.corridorSharedSubBlocs.join(', ') || 'AU only'})
          </button>

          {strategy.availableBlocs.map((bloc) => (
            <button
              key={bloc}
              type="button"
              onClick={() => {
                setMapMode('blocs');
                setActiveBlocFilter(bloc);
              }}
              className={`${BTN_FILTER} ${
                mapMode === 'blocs' && activeBlocFilter === bloc
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-900'
              }`}
            >
              {bloc}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <AfricaGeoMapCard
          brief={brief}
          strategy={strategy}
          mapMode={mapMode}
          activeBlocFilter={activeBlocFilter}
          inspectedCountryId={inspectedCountryId}
          onSelectInspected={setInspectedCountryId}
          onSelectHome={onSelectHome}
          onSelectTarget={onSelectTarget}
          onInspectSource={onInspectSource}
        />

        <section
          aria-labelledby="heading-ease-commonalities"
          className="lg:col-span-5 space-y-5"
        >
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">
                  Corridor Ease-of-Market-Entry Index
                </p>
                <h3
                  id="heading-ease-commonalities"
                  className="text-2xl font-bold font-mono tabular-nums text-slate-900"
                >
                  {strategy.easeScore}/100{' '}
                  <span
                    className={`text-sm font-sans font-semibold ml-1 ${
                      strategy.easeTier === 'High Alignment'
                        ? 'text-emerald-800'
                        : strategy.easeTier === 'Moderate Alignment'
                          ? 'text-amber-800'
                          : 'text-red-700'
                    }`}
                  >
                    ({strategy.easeTier})
                  </span>
                </h3>
              </div>
              <Compass className="w-5 h-5 text-emerald-800 shrink-0 mt-1" aria-hidden="true" />
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  strategy.easeTier === 'High Alignment'
                    ? 'bg-emerald-700'
                    : strategy.easeTier === 'Moderate Alignment'
                      ? 'bg-amber-600'
                      : 'bg-red-600'
                }`}
                style={{ width: `${strategy.easeScore}%` }}
              />
            </div>

            <div className="divide-y divide-slate-200">
              {strategy.commonalities.map((dim) => (
                <div key={dim.id} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      {dim.status === 'aligned' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                      ) : dim.status === 'partial' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />
                      )}
                      <span>{dim.factor}</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      {dim.points}/{dim.maxPoints} pts
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{dim.summary}</p>
                  <div>
                    <SourceTag source={dim.source} onInspect={onInspectSource} compact />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Fellow Shared-Bloc Markets ({strategy.fellowBlocMarkets.length})
              </h3>
              <span className="text-xs font-mono text-slate-500">
                {strategy.corridorSharedSubBlocs.join(', ') || 'No sub-regional overlap'}
              </span>
            </div>

            {strategy.fellowBlocMarkets.length === 0 ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                {brief.home.countryName} and {brief.target.countryName} share no sub-regional trade bloc outside the African Union. Use the map’s bloc highlight strip above to inspect {brief.home.countryName}’s direct regional neighbors.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 max-h-64 overflow-y-auto">
                {strategy.fellowBlocMarkets.slice(0, 8).map((peer) => (
                  <button
                    key={peer.dossier.id}
                    type="button"
                    onClick={() => onSelectTarget(peer.dossier.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-1 rounded transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {peer.dossier.countryName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Shared: {peer.sharedWithCorridor.join(', ')} · {peer.languageLabel}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-emerald-800 shrink-0 tabular-nums">
                      <span>{peer.easeFromHome}/100</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
