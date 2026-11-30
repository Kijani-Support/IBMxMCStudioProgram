import { PinOff } from 'lucide-react';
import { MarketScreeningRow } from '../lib/marketComparison';
import { LaunchBrief } from '../lib/types';

interface PinnedMarketsMatrixProps {
  brief: LaunchBrief;
  pinnedRows: MarketScreeningRow[];
  onTogglePin: (id: string) => void;
  onSelectTarget: (targetId: string) => void;
}

export function PinnedMarketsMatrix({
  brief,
  pinnedRows,
  onTogglePin,
  onSelectTarget,
}: PinnedMarketsMatrixProps) {
  if (pinnedRows.length === 0) return null;

  return (
    <section
      aria-labelledby="heading-pinned-matrix"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 id="heading-pinned-matrix" className="text-base font-semibold text-slate-900">
            Shortlisted Target Markets vs. {brief.home.countryName} ({pinnedRows.length}/4 pinned)
          </h2>
          <p className="text-xs text-slate-500">
            Pin up to 4 target countries from the 54-country table below to compare regulators, blocs, and tax side-by-side
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="py-3 px-5 w-40 font-semibold">Dimension</th>
              <th className="py-3 px-4 font-semibold text-slate-900">
                Home: {brief.home.countryName}
              </th>
              {pinnedRows.map((row) => (
                <th key={row.dossier.id} className="py-3 px-4 font-semibold text-emerald-900 min-w-[190px]">
                  <div className="flex items-center justify-between gap-2">
                    <span>{row.dossier.countryName}</span>
                    <button
                      type="button"
                      onClick={() => onTogglePin(row.dossier.id)}
                      title={`Unpin ${row.dossier.countryName}`}
                      aria-label={`Unpin ${row.dossier.countryName}`}
                      className="text-slate-400 hover:text-red-700 cursor-pointer"
                    >
                      <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            <tr>
              <td className="py-2.5 px-5 font-medium text-slate-700">Central Bank</td>
              <td className="py-2.5 px-4 text-slate-700">{brief.home.centralBank.name}</td>
              {pinnedRows.map((row) => (
                <td key={row.dossier.id} className="py-2.5 px-4 text-slate-800">
                  {row.centralBank}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-5 font-medium text-slate-700">
                {brief.sector} Regulator
              </td>
              <td className="py-2.5 px-4 text-slate-700">
                {brief.regulators[2]?.homeName || 'See §4'}
              </td>
              {pinnedRows.map((row) => (
                <td key={row.dossier.id} className="py-2.5 px-4 text-slate-800">
                  {row.sectorRegulator}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-5 font-medium text-slate-700">Shared Sub-Blocs</td>
              <td className="py-2.5 px-4 text-slate-700">
                {brief.home.overview.regionalBlocs.value
                  .filter((b) => !/african union/i.test(b))
                  .join(', ')}
              </td>
              {pinnedRows.map((row) => (
                <td key={row.dossier.id} className="py-2.5 px-4 font-medium text-emerald-900">
                  {row.sharedSubBlocs.length > 0 ? row.sharedSubBlocs.join(', ') : 'None (AU only)'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-5 font-medium text-slate-700">Official Language</td>
              <td className="py-2.5 px-4 text-slate-700">
                {brief.home.overview.officialLanguages.value.join(', ')}
              </td>
              {pinnedRows.map((row) => (
                <td key={row.dossier.id} className="py-2.5 px-4 text-slate-800">
                  {row.languageLabel}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-5 font-medium text-slate-700">CIT / Standard VAT</td>
              <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                {brief.taxes.corporateTax.homeRaw} / {brief.taxes.vat.homeRaw}
              </td>
              {pinnedRows.map((row) => (
                <td key={row.dossier.id} className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
                  {row.dossier.tax.corporateTaxRaw} / {row.dossier.tax.vatRaw}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 px-5 font-medium text-slate-700">Critical Audit Flags</td>
              <td className="py-2.5 px-4 font-mono text-slate-500">Baseline</td>
              {pinnedRows.map((row) => (
                <td key={row.dossier.id} className="py-2.5 px-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono font-semibold ${
                        row.criticalFlags > 0 ? 'text-red-700' : 'text-emerald-800'
                      }`}
                    >
                      {row.criticalFlags} critical
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectTarget(row.dossier.id)}
                      className="text-emerald-800 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open Brief →
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
