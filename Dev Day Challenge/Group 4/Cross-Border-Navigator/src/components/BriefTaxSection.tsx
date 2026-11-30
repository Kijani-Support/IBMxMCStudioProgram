import { Scale } from 'lucide-react';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';

interface BriefTaxSectionProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

export function BriefTaxSection({ brief, onInspectSource }: BriefTaxSectionProps) {
  const { home, target, sector, taxes, blocs } = brief;

  return (
    <section
      id="taxes"
      aria-labelledby="heading-taxes"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Scale className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          <h2 id="heading-taxes" className="text-base font-semibold text-slate-900">
            03. Tax &amp; Investment Differences
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          Corporate income tax · VAT · Investment incentives
        </span>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden divide-y divide-slate-200 text-sm">
        <div className="p-4 space-y-2.5">
          <h3 className="font-semibold text-slate-900">Standard Corporate Income Tax</h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 block">{home.countryName}</span>
              <p className="font-mono tabular-nums font-semibold text-slate-900">
                {taxes.corporateTax.homeRaw}
              </p>
              <SourceTag source={taxes.corporateTax.homeSource} onInspect={onInspectSource} compact />
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200 space-y-1">
              <span className="text-emerald-800 block">{target.countryName}</span>
              <p className="font-mono tabular-nums font-semibold text-emerald-900">
                {taxes.corporateTax.targetRaw}
              </p>
              <SourceTag source={taxes.corporateTax.targetSource} onInspect={onInspectSource} compact />
            </div>
          </div>
          <p className="text-xs text-slate-700">{taxes.corporateTax.deltaSummary}</p>
        </div>

        <div className="p-4 space-y-2.5">
          <h3 className="font-semibold text-slate-900">Standard VAT / Sales Tax</h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 block">{home.countryName}</span>
              <p className="font-mono tabular-nums font-semibold text-slate-900">
                {taxes.vat.homeRaw}
              </p>
              <SourceTag source={taxes.vat.homeSource} onInspect={onInspectSource} compact />
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200 space-y-1">
              <span className="text-emerald-800 block">{target.countryName}</span>
              <p className="font-mono tabular-nums font-semibold text-emerald-900">
                {taxes.vat.targetRaw}
              </p>
              <SourceTag source={taxes.vat.targetSource} onInspect={onInspectSource} compact />
            </div>
          </div>
          <p className="text-xs text-slate-700">{taxes.vat.deltaSummary}</p>
        </div>

        <div className="p-4 space-y-2.5">
          <h3 className="font-semibold text-slate-900">Investment Agency &amp; Incentives</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 block">{home.countryName}</span>
              <p className="font-medium text-slate-800">{taxes.investmentAgency.home.value}</p>
              <p className="text-slate-600">{taxes.incentives.home.value.join(' · ') || 'See dossier'}</p>
              <SourceTag source={taxes.investmentAgency.home.source} onInspect={onInspectSource} compact />
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200 space-y-1">
              <span className="text-emerald-800 block">{target.countryName}</span>
              <p className="font-medium text-emerald-900">{taxes.investmentAgency.target.value}</p>
              <p className="text-slate-600">{taxes.incentives.target.value.join(' · ') || 'See dossier'}</p>
              <SourceTag source={taxes.investmentAgency.target.source} onInspect={onInspectSource} compact />
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{taxes.considerations.target.value}</p>
        </div>
      </div>

      {/* Tablet & Desktop Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[620px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
              <th className="py-3 px-6 w-52">Tax / Fiscal Item</th>
              <th className="py-3 px-4">{home.countryName} (Home)</th>
              <th className="py-3 px-4">{target.countryName} (Target)</th>
              <th className="py-3 px-6">Difference &amp; Impact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            <tr className="align-top">
              <td className="py-4 px-6 font-medium text-slate-900">Standard Corporate Income Tax</td>
              <td className="py-4 px-4 space-y-1">
                <p className="font-mono tabular-nums font-semibold text-slate-900">
                  {taxes.corporateTax.homeRaw}
                </p>
                <SourceTag source={taxes.corporateTax.homeSource} onInspect={onInspectSource} compact />
              </td>
              <td className="py-4 px-4 space-y-1">
                <p className="font-mono tabular-nums font-semibold text-emerald-900">
                  {taxes.corporateTax.targetRaw}
                </p>
                <SourceTag source={taxes.corporateTax.targetSource} onInspect={onInspectSource} compact />
              </td>
              <td className="py-4 px-6 text-slate-700">{taxes.corporateTax.deltaSummary}</td>
            </tr>

            <tr className="align-top">
              <td className="py-4 px-6 font-medium text-slate-900">Standard VAT / Sales Tax</td>
              <td className="py-4 px-4 space-y-1">
                <p className="font-mono tabular-nums font-semibold text-slate-900">
                  {taxes.vat.homeRaw}
                </p>
                <SourceTag source={taxes.vat.homeSource} onInspect={onInspectSource} compact />
              </td>
              <td className="py-4 px-4 space-y-1">
                <p className="font-mono tabular-nums font-semibold text-emerald-900">
                  {taxes.vat.targetRaw}
                </p>
                <SourceTag source={taxes.vat.targetSource} onInspect={onInspectSource} compact />
              </td>
              <td className="py-4 px-6 text-slate-700">{taxes.vat.deltaSummary}</td>
            </tr>

            <tr className="align-top">
              <td className="py-4 px-6 font-medium text-slate-900">Investment Agency &amp; Incentives</td>
              <td className="py-4 px-4 space-y-1.5">
                <p className="font-medium text-slate-800">{taxes.investmentAgency.home.value}</p>
                <p className="text-xs text-slate-600">
                  {taxes.incentives.home.value.join(' · ') || 'See dossier'}
                </p>
                <SourceTag source={taxes.investmentAgency.home.source} onInspect={onInspectSource} compact />
              </td>
              <td className="py-4 px-4 space-y-1.5">
                <p className="font-medium text-emerald-900">{taxes.investmentAgency.target.value}</p>
                <p className="text-xs text-slate-600">
                  {taxes.incentives.target.value.join(' · ') || 'See dossier'}
                </p>
                <SourceTag source={taxes.investmentAgency.target.source} onInspect={onInspectSource} compact />
              </td>
              <td className="py-4 px-6 text-xs text-slate-600 leading-relaxed">
                {taxes.considerations.target.value}
                <div className="mt-1.5">
                  <SourceTag source={taxes.considerations.target.source} onInspect={onInspectSource} compact />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Entity Holding Structure Guidance */}
      <div className="border-t border-slate-200 bg-slate-50/50 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
              Option A · Local Subsidiary in {target.countryName}
            </h3>
            <SourceTag source={taxes.considerations.target.source} onInspect={onInspectSource} compact />
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Ring-fences {home.countryName} parent liability, qualifies for{' '}
            <strong className="font-medium text-slate-900">{taxes.investmentAgency.target.value}</strong>{' '}
            incentives ({taxes.incentives.target.value.slice(0, 2).join(', ') || 'SEZ / tax regimes'}), and unlocks{' '}
            {blocs.targetOnlyBlocs.filter((b) => !/african union/i.test(b)).length > 0
              ? `${blocs.targetOnlyBlocs.filter((b) => !/african union/i.test(b)).join('/')} rules-of-origin trade access.`
              : 'local regulated licensing.'}{' '}
            Dividend repatriation triggers cross-border WHT (5–15% baseline — verify treaty).
          </p>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Option B · Registered Foreign Branch ({home.countryName} Parent)
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            Faster initial setup for pilot B2B contracts, but exposes the {home.countryName} parent balance sheet directly to {target.countryName} obligations, may be ineligible for local{' '}
            {sector.toLowerCase()} operating licenses or {taxes.investmentAgency.target.value} incentives, and still requires {target.countryName} corporate tax ({taxes.corporateTax.targetRaw}) &amp; VAT ({taxes.vat.targetRaw}) registration.
          </p>
        </div>
      </div>
    </section>
  );
}
