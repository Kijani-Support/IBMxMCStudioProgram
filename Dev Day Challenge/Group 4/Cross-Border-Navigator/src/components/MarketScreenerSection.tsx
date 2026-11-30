import { ArrowRight, Filter, Globe2, Pin, Search } from 'lucide-react';
import { MarketScreeningRow } from '../lib/marketComparison';
import { LaunchBrief } from '../lib/types';
import {
  BTN_COMPACT_DARK,
  BTN_COMPACT_EMERALD,
  BTN_COMPACT_OUTLINE,
  BTN_FILTER,
} from './uiButton';

export type ScreenerFilter = 'all' | 'shared-bloc' | 'same-lang' | 'lower-cit' | 'low-risk';
export type SortKey = 'fit' | 'cit' | 'vat' | 'name';

interface MarketScreenerSectionProps {
  brief: LaunchBrief;
  totalCount: number;
  visibleRows: MarketScreeningRow[];
  pinnedIds: string[];
  query: string;
  filter: ScreenerFilter;
  sortBy: SortKey;
  onQueryChange: (q: string) => void;
  onFilterChange: (f: ScreenerFilter) => void;
  onSortChange: (s: SortKey) => void;
  onTogglePin: (id: string) => void;
  onSelectTarget: (targetId: string) => void;
}

export function MarketScreenerSection({
  brief,
  totalCount,
  visibleRows,
  pinnedIds,
  query,
  filter,
  sortBy,
  onQueryChange,
  onFilterChange,
  onSortChange,
  onTogglePin,
  onSelectTarget,
}: MarketScreenerSectionProps) {
  return (
    <section
      aria-labelledby="heading-market-screener"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Globe2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <div>
              <h2 id="heading-market-screener" className="text-base font-semibold text-slate-900">
                All {totalCount} Expansion Markets from {brief.home.countryName} ({brief.sector})
              </h2>
              <p className="text-xs text-slate-500">
                Ranked by shared regional bloc, language continuity, tax parity, and dossier hygiene
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Filter country, bloc, bank..."
                aria-label="Filter expansion markets"
                className="w-full h-10 sm:h-9 pl-8 pr-3 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <select
              aria-label="Sort expansion markets"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortKey)}
              className="w-full sm:w-auto h-10 sm:h-9 px-3 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-700 cursor-pointer"
            >
              <option value="fit">Sort: Expansion Fit</option>
              <option value="cit">Sort: Lowest CIT</option>
              <option value="vat">Sort: Lowest VAT</option>
              <option value="name">Sort: Country A–Z</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 mr-1 whitespace-nowrap shrink-0">
            <Filter className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Filter:</span>
          </span>
          {(
            [
              ['all', `All (${totalCount})`],
              ['shared-bloc', 'Shared Sub-Bloc'],
              ['same-lang', 'Shared Language'],
              ['lower-cit', 'CIT ≤ Home'],
              ['low-risk', '0 Critical Sector Flags'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onFilterChange(key)}
              className={`${BTN_FILTER} ${
                filter === key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden divide-y divide-slate-200 text-xs">
        {visibleRows.length === 0 ? (
          <div className="py-8 px-4 text-center text-sm text-slate-500">
            No countries match your current filter.
          </div>
        ) : (
          visibleRows.map((row) => {
            const isCurrentTarget = row.dossier.id === brief.target.id;
            const isPinned = pinnedIds.includes(row.dossier.id);

            return (
              <div
                key={row.dossier.id}
                className={`p-4 space-y-3 ${isCurrentTarget ? 'bg-emerald-50/40' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {row.dossier.countryName}
                    </p>
                    <p className="text-slate-500 truncate">
                      {row.dossier.overview.capital.value} · {row.dossier.overview.currency.value}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 shrink-0">
                    {row.fitScore}/100 Fit
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <div>
                    <span className="font-sans text-slate-500 block">CIT</span>
                    <span className="font-semibold text-slate-900">
                      {row.citRate !== null ? `${row.citRate}%` : row.dossier.tax.corporateTaxRaw}
                    </span>
                  </div>
                  <div>
                    <span className="font-sans text-slate-500 block">VAT</span>
                    <span className="font-semibold text-slate-900">
                      {row.vatRate !== null ? `${row.vatRate}%` : row.dossier.tax.vatRaw}
                    </span>
                  </div>
                  <div>
                    <span className="font-sans text-slate-500 block">Blocs</span>
                    <span className="font-sans font-medium text-emerald-900 truncate block">
                      {row.sharedSubBlocs.length > 0 ? row.sharedSubBlocs.join(', ') : 'No sub-bloc'}
                    </span>
                  </div>
                  <div>
                    <span className="font-sans text-slate-500 block">Audit</span>
                    <span
                      className={
                        row.criticalFlags > 0
                          ? 'text-red-700 font-semibold'
                          : 'text-emerald-800 font-medium'
                      }
                    >
                      {row.criticalFlags} crit
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onTogglePin(row.dossier.id)}
                    aria-label={
                      isPinned ? `Unpin ${row.dossier.countryName}` : `Pin ${row.dossier.countryName}`
                    }
                    className={`${BTN_COMPACT_OUTLINE} w-full ${
                      isPinned ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : ''
                    }`}
                  >
                    <Pin className="w-3 h-3" aria-hidden="true" />
                    <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTarget(row.dossier.id)}
                    className={`${isCurrentTarget ? BTN_COMPACT_DARK : BTN_COMPACT_EMERALD} w-full`}
                  >
                    <span>{isCurrentTarget ? 'Active Brief' : 'Set Target'}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tablet & Desktop Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[740px] text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
              <th className="py-3 px-5">Country &amp; Currency</th>
              <th className="py-3 px-4">Shared Blocs</th>
              <th className="py-3 px-4">Language</th>
              <th className="py-3 px-4">CIT (Δ)</th>
              <th className="py-3 px-4">VAT (Δ)</th>
              <th className="py-3 px-4">Audit</th>
              <th className="py-3 px-4">Fit</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                  No countries match your current filter.
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const isCurrentTarget = row.dossier.id === brief.target.id;
                const isPinned = pinnedIds.includes(row.dossier.id);

                return (
                  <tr
                    key={row.dossier.id}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      isCurrentTarget ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-900 text-sm">
                        {row.dossier.countryName}
                      </div>
                      <div className="text-slate-500">
                        {row.dossier.overview.capital.value} · {row.dossier.overview.currency.value}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {row.sharedSubBlocs.length > 0 ? (
                        <span className="font-medium text-emerald-900">
                          {row.sharedSubBlocs.join(', ')}
                        </span>
                      ) : (
                        <span className="text-slate-400">No sub-bloc</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{row.languageLabel}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-900">
                      {row.citRate !== null ? `${row.citRate}%` : row.dossier.tax.corporateTaxRaw}
                      {row.citDeltaPp !== null && row.citDeltaPp !== 0 && (
                        <span
                          className={`ml-1 ${
                            row.citDeltaPp < 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          ({row.citDeltaPp > 0 ? `+${row.citDeltaPp}` : row.citDeltaPp})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-900">
                      {row.vatRate !== null ? `${row.vatRate}%` : row.dossier.tax.vatRaw}
                      {row.vatDeltaPp !== null && row.vatDeltaPp !== 0 && (
                        <span
                          className={`ml-1 ${
                            row.vatDeltaPp < 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          ({row.vatDeltaPp > 0 ? `+${row.vatDeltaPp}` : row.vatDeltaPp})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      <span
                        className={
                          row.criticalFlags > 0
                            ? 'text-red-700 font-semibold'
                            : 'text-emerald-800 font-medium'
                        }
                      >
                        {row.criticalFlags} crit
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900">
                      {row.fitScore}/100
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTogglePin(row.dossier.id)}
                          aria-label={
                            isPinned
                              ? `Unpin ${row.dossier.countryName}`
                              : `Pin ${row.dossier.countryName}`
                          }
                          className={`${BTN_COMPACT_OUTLINE} ${
                            isPinned ? '!border-emerald-700 !bg-emerald-50 !text-emerald-900' : ''
                          }`}
                        >
                          <Pin className="w-3 h-3" aria-hidden="true" />
                          <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTarget(row.dossier.id)}
                          className={isCurrentTarget ? BTN_COMPACT_DARK : BTN_COMPACT_EMERALD}
                        >
                          <span>{isCurrentTarget ? 'Active Brief' : 'Set Target'}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
