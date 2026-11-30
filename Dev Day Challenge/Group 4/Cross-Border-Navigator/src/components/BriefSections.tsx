import { AlertTriangle, CheckCircle2, Landmark } from 'lucide-react';
import { LaunchBrief, SourceRef } from '../lib/types';
import { BriefLanguageBlocSection } from './BriefLanguageBlocSection';
import { BriefTaxSection } from './BriefTaxSection';
import { SourceTag } from './SourceTag';

interface BriefSectionsProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

export function BriefSections({ brief, onInspectSource }: BriefSectionsProps) {
  const { home, target, sector, regulators, compliance } = brief;

  return (
    <div className="space-y-8">
      {/* 1. Regulators to Engage */}
      <section
        id="regulators"
        aria-labelledby="heading-regulators"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Landmark className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-regulators" className="text-base font-semibold text-slate-900">
              01. Regulators to Engage ({target.countryName} vs. {home.countryName})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Central bank · Data protection · {sector} authority
          </span>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-200 text-sm">
          {regulators.map((row) => (
            <div key={row.role} className="p-4 space-y-3">
              <h3 className="font-semibold text-slate-900">{row.role}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <span className="font-medium text-slate-500 block">Home: {home.countryName}</span>
                  <p className="font-medium text-slate-800">{row.homeName}</p>
                  <SourceTag source={row.homeSource} onInspect={onInspectSource} compact />
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200 space-y-1.5">
                  <span className="font-medium text-emerald-800 block">Target: {target.countryName}</span>
                  <p className="font-semibold text-emerald-900">{row.targetName}</p>
                  <SourceTag source={row.targetSource} onInspect={onInspectSource} compact />
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{row.founderAction}</p>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[620px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-3 px-6 w-48">Regulatory Role</th>
                <th className="py-3 px-4">Home: {home.countryName}</th>
                <th className="py-3 px-4">Target: {target.countryName}</th>
                <th className="py-3 px-6">What this means for your launch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {regulators.map((row) => (
                <tr key={row.role} className="hover:bg-slate-50/60 transition-colors align-top">
                  <td className="py-4 px-6 font-medium text-slate-900">{row.role}</td>
                  <td className="py-4 px-4 space-y-1.5">
                    <p className="font-medium text-slate-800">{row.homeName}</p>
                    <div>
                      <SourceTag source={row.homeSource} onInspect={onInspectSource} />
                    </div>
                  </td>
                  <td className="py-4 px-4 space-y-1.5">
                    <p className="font-semibold text-emerald-900">{row.targetName}</p>
                    <div>
                      <SourceTag source={row.targetSource} onInspect={onInspectSource} />
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-600 leading-relaxed">{row.founderAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Sector Compliance Steps */}
      <section
        id="compliance"
        aria-labelledby="heading-compliance"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-compliance" className="text-base font-semibold text-slate-900">
              02. Sector Compliance Steps — {sector}
            </h2>
          </div>
          <SourceTag source={compliance.targetSource} onInspect={onInspectSource} />
        </div>

        {compliance.preambleWarning && (
          <div className="px-4 sm:px-6 py-3 bg-amber-50/70 border-b border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 flex flex-wrap items-center justify-between gap-2">
              <span>{compliance.preambleWarning}</span>
              {compliance.preambleSource && (
                <SourceTag source={compliance.preambleSource} onInspect={onInspectSource} compact />
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Target Checklist */}
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Target Requirements in {target.countryName}
              </h3>
              <SourceTag source={compliance.targetSource} onInspect={onInspectSource} compact />
            </div>

            <ol className="space-y-3.5">
              {compliance.founderChecklist.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono tabular-nums text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded w-6 h-6 inline-flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-900">
                      {item.step.charAt(0).toUpperCase() + item.step.slice(1)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.status === 'cross-border'
                        ? 'Cross-border trigger — verify export permits & border SPS rules'
                        : item.status === 'verify-authority'
                          ? 'Generic template label — confirm exact national agency & fee schedule'
                          : 'Target statutory filing required before launch'}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Home Baseline Comparison */}
          <div className="p-4 sm:p-6 space-y-4 bg-slate-50/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Home Baseline ({home.countryName})
              </h3>
              <SourceTag source={compliance.homeSource} onInspect={onInspectSource} compact />
            </div>

            <ol className="space-y-3">
              {compliance.homeSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="font-mono tabular-nums text-xs text-slate-500 w-5 shrink-0 mt-0.5">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
              <strong className="font-medium text-slate-800">Comparison note:</strong>{' '}
              {compliance.homeRaw === compliance.targetRaw
                ? `Both ${home.fileName} and ${target.fileName} use identical generic compliance phrasing for ${sector}. That signals the compliance table has not yet been localized with ${target.countryName}-specific agency names or statutory fee amounts.`
                : `${target.countryName} introduces distinct ${sector.toLowerCase()} requirements relative to ${home.countryName}; verify each named step locally.`}
            </div>
          </div>
        </div>
      </section>

      <BriefTaxSection brief={brief} onInspectSource={onInspectSource} />
      <BriefLanguageBlocSection brief={brief} onInspectSource={onInspectSource} />
    </div>
  );
}
