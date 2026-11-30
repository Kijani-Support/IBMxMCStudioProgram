import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { calculateTaxImpact } from '../lib/marketComparison';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';

interface TaxImpactSimulatorProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

function formatUsd(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return 'N/A';
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString('en-US');
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function TaxImpactSimulator({ brief, onInspectSource }: TaxImpactSimulatorProps) {
  const [annualRevenueUsd, setAnnualRevenueUsd] = useState<number>(500000);
  const [profitMarginPct, setProfitMarginPct] = useState<number>(20);
  const [repatriateSharePct, setRepatriateSharePct] = useState<number>(50);
  const [whtRatePct, setWhtRatePct] = useState<number>(10);

  const taxImpact = useMemo(
    () =>
      calculateTaxImpact(brief, {
        annualRevenueUsd,
        profitMarginPct,
        repatriateSharePct,
        whtRatePct,
      }),
    [brief, annualRevenueUsd, profitMarginPct, repatriateSharePct, whtRatePct],
  );

  return (
    <section
      aria-labelledby="heading-tax-simulator"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Calculator className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="heading-tax-simulator" className="text-base font-semibold text-slate-900">
              Tax &amp; Repatriation Impact Simulator ({brief.home.countryName} vs. {brief.target.countryName})
            </h2>
            <p className="text-xs text-slate-500">
              CIT &amp; VAT rates are parsed live from §5; revenue, margin, and 5–15% WHT assumptions are founder-editable
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SourceTag source={brief.taxes.corporateTax.homeSource} onInspect={onInspectSource} compact />
          <SourceTag source={brief.taxes.corporateTax.targetSource} onInspect={onInspectSource} compact />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="lg:col-span-5 p-4 sm:p-6 space-y-4 bg-slate-50/40">
          <div>
            <label htmlFor="sim-revenue" className="block text-xs font-medium text-slate-700 mb-1">
              Projected Annual Target Revenue (USD)
            </label>
            <input
              id="sim-revenue"
              type="number"
              min={0}
              step={25000}
              value={annualRevenueUsd}
              onChange={(e) => setAnnualRevenueUsd(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-margin" className="block text-xs font-medium text-slate-700 mb-1">
                Pre-Tax Margin (%)
              </label>
              <input
                id="sim-margin"
                type="number"
                min={0}
                max={100}
                value={profitMarginPct}
                onChange={(e) =>
                  setProfitMarginPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                }
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <div>
              <label htmlFor="sim-repat" className="block text-xs font-medium text-slate-700 mb-1">
                Repatriated Share (%)
              </label>
              <input
                id="sim-repat"
                type="number"
                min={0}
                max={100}
                value={repatriateSharePct}
                onChange={(e) =>
                  setRepatriateSharePct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                }
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
              <label htmlFor="sim-wht">
                Cross-Border Withholding Tax (§5 baseline: 5–15%)
              </label>
              <span className="font-mono tabular-nums font-semibold text-emerald-900">
                {whtRatePct}%
              </span>
            </div>
            <input
              id="sim-wht"
              type="range"
              min={0}
              max={25}
              step={1}
              value={whtRatePct}
              onChange={(e) => setWhtRatePct(Number(e.target.value))}
              className="w-full accent-emerald-800 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>0%</span>
              <span>5% treaty</span>
              <span>15% standard</span>
              <span>25%</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 p-4 sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="pb-2.5 pr-4">Annual Metric (USD)</th>
                  <th className="pb-2.5 px-3">{brief.home.countryName} Baseline</th>
                  <th className="pb-2.5 px-3">{brief.target.countryName} Target</th>
                  <th className="pb-2.5 pl-3 text-right">Net Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                <tr>
                  <td className="py-3 pr-4 font-sans font-medium text-slate-700">
                    Corporate Income Tax
                  </td>
                  <td className="py-3 px-3 text-slate-800">
                    {formatUsd(taxImpact.home.corporateTaxUsd)}{' '}
                    <span className="text-xs text-slate-400">({taxImpact.home.citRate ?? '?'}%)</span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-emerald-900">
                    {formatUsd(taxImpact.target.corporateTaxUsd)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({taxImpact.target.citRate ?? '?'}%)
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right text-xs">
                    {taxImpact.annualCitSavingsUsd === null
                      ? 'N/A'
                      : taxImpact.annualCitSavingsUsd === 0
                        ? '0 delta'
                        : taxImpact.annualCitSavingsUsd > 0
                          ? `${formatUsd(taxImpact.annualCitSavingsUsd)} saved`
                          : `${formatUsd(Math.abs(taxImpact.annualCitSavingsUsd))} higher`}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-sans font-medium text-slate-700">
                    Cross-Border WHT on Repatriation
                  </td>
                  <td className="py-3 px-3 text-slate-400">$0 (domestic)</td>
                  <td className="py-3 px-3 font-semibold text-amber-800">
                    {formatUsd(taxImpact.target.withholdingTaxUsd)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({whtRatePct}% on {repatriateSharePct}%)
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right text-xs text-amber-800">
                    Verify bilateral treaty
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-sans font-medium text-slate-700">
                    Gross VAT / Sales Tax Collected
                  </td>
                  <td className="py-3 px-3 text-slate-800">
                    {formatUsd(taxImpact.home.vatCollectedUsd)}{' '}
                    <span className="text-xs text-slate-400">({taxImpact.home.vatRate ?? '?'}%)</span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    {formatUsd(taxImpact.target.vatCollectedUsd)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({taxImpact.target.vatRate ?? '?'}%)
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right text-xs text-slate-600">
                    {taxImpact.vatCashflowDeltaUsd === null
                      ? 'N/A'
                      : `${taxImpact.vatCashflowDeltaUsd >= 0 ? '+' : ''}${formatUsd(taxImpact.vatCashflowDeltaUsd)} pass-through`}
                  </td>
                </tr>
                <tr className="bg-slate-50/80">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-900">
                    Net Retained After CIT &amp; WHT
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    {formatUsd(taxImpact.home.netRetainedUsd)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-emerald-900">
                    {formatUsd(taxImpact.target.netRetainedUsd)}
                  </td>
                  <td className="py-3 pl-3 text-right text-xs font-semibold text-slate-800">
                    {taxImpact.netAfterTaxDeltaUsd === null
                      ? 'N/A'
                      : taxImpact.netAfterTaxDeltaUsd === 0
                        ? '0 delta'
                        : taxImpact.netAfterTaxDeltaUsd < 0
                          ? `${formatUsd(Math.abs(taxImpact.netAfterTaxDeltaUsd))} cross-border drag`
                          : `${formatUsd(taxImpact.netAfterTaxDeltaUsd)} net upside`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
