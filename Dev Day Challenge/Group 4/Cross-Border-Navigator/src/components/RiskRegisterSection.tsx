import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Scale,
  Settings2,
  ShieldAlert,
} from 'lucide-react';
import { RiskCategory, RiskItem } from '../lib/riskAndTimeline';
import { SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';

export function RiskCategoryIcon({ category }: { category: RiskCategory }) {
  if (category === 'Regulatory') {
    return <ShieldAlert className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />;
  }
  if (category === 'Tax') {
    return <Scale className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />;
  }
  return <Settings2 className="w-3.5 h-3.5 text-emerald-800 shrink-0" aria-hidden="true" />;
}

interface RiskRegisterSectionProps {
  visibleItems: RiskItem[];
  onInspectSource: (source: SourceRef) => void;
}

export function RiskRegisterSection({
  visibleItems,
  onInspectSource,
}: RiskRegisterSectionProps) {
  return (
    <section
      aria-labelledby="heading-risk-register"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 id="heading-risk-register" className="text-sm font-semibold text-slate-900">
          Route Risk Register &amp; Source Citations ({visibleItems.length})
        </h3>
        <span className="text-xs text-slate-500">Click any source tag to inspect raw markdown</span>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden divide-y divide-slate-200 text-xs">
        {visibleItems.map((item) => (
          <div key={item.id} className="p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                <RiskCategoryIcon category={item.category} />
                <span>{item.category}</span>
              </span>
              {item.quadrant === 'high-impact-high-prob' ? (
                <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                  <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                  High × High
                </span>
              ) : item.impact === 'high' || item.probability === 'high' ? (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  {item.impact === 'high' ? 'High × Low' : 'Low × High'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Low × Low
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-slate-900">{item.title}</p>
            <p className="text-slate-600 leading-relaxed">{item.summary}</p>
            <p className="text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-2.5 leading-relaxed">
              <strong className="font-semibold text-slate-900">Mitigation:</strong> {item.mitigation}
            </p>
            <div>
              <SourceTag source={item.source} onInspect={onInspectSource} compact />
            </div>
          </div>
        ))}
      </div>

      {/* Tablet & Desktop Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[720px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
              <th className="py-3 px-4 sm:px-6">Category</th>
              <th className="py-3 px-4">Risk Factor</th>
              <th className="py-3 px-4">Impact × Prob</th>
              <th className="py-3 px-4">Mitigation Action</th>
              <th className="py-3 px-4 sm:px-6 text-right">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visibleItems.map((item) => (
              <tr key={item.id} className="align-top hover:bg-slate-50/60">
                <td className="py-3.5 px-4 sm:px-6 font-medium text-slate-900 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <RiskCategoryIcon category={item.category} />
                    <span>{item.category}</span>
                  </span>
                </td>
                <td className="py-3.5 px-4 space-y-1 max-w-xs">
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-slate-600 leading-relaxed">{item.summary}</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  {item.quadrant === 'high-impact-high-prob' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                      <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                      High × High
                    </span>
                  ) : item.impact === 'high' || item.probability === 'high' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      {item.impact === 'high' ? 'High × Low' : 'Low × High'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Low × Low
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-4 text-slate-700 leading-relaxed max-w-sm">
                  {item.mitigation}
                </td>
                <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                  <SourceTag source={item.source} onInspect={onInspectSource} compact />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
