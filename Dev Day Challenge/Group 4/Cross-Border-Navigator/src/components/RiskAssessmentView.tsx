import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import {
  buildComplianceGapHeatmap,
  buildRiskAssessment,
  RiskCategory,
  RiskItem,
  RiskQuadrant,
} from '../lib/riskAndTimeline';
import { LaunchBrief, SourceRef } from '../lib/types';
import { ComplianceGapHeatmap } from './ComplianceGapHeatmap';
import { RiskCategoryIcon, RiskRegisterSection } from './RiskRegisterSection';
import { SourceTag } from './SourceTag';
import { BTN_FILTER } from './uiButton';

interface RiskAssessmentViewProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

type CategoryFilter = 'All' | RiskCategory;

interface QuadrantConfig {
  id: RiskQuadrant;
  title: string;
  actionHint: string;
  containerClass: string;
  headerClass: string;
  badgeClass: string;
}

const QUADRANTS: QuadrantConfig[] = [
  {
    id: 'high-impact-low-prob',
    title: 'High Impact · Low Probability',
    actionHint: 'Monitor statutory SLA & prepare backup filing package',
    containerClass: 'border-amber-200 bg-amber-50/20',
    headerClass: 'border-b border-amber-200/80 bg-amber-50/70',
    badgeClass: 'text-amber-900',
  },
  {
    id: 'high-impact-high-prob',
    title: 'High Impact · High Probability',
    actionHint: 'Mitigate & verify with authority before legal commitment',
    containerClass: 'border-red-200 bg-red-50/25',
    headerClass: 'border-b border-red-200/80 bg-red-50/80',
    badgeClass: 'text-red-900',
  },
  {
    id: 'low-impact-low-prob',
    title: 'Low Impact · Low Probability',
    actionHint: 'Track as standard launch checklist item',
    containerClass: 'border-emerald-200 bg-emerald-50/20',
    headerClass: 'border-b border-emerald-200/80 bg-emerald-50/60',
    badgeClass: 'text-emerald-900',
  },
  {
    id: 'low-impact-high-prob',
    title: 'Low Impact · High Probability',
    actionHint: 'Standardize in contracts, ERP & local workflows',
    containerClass: 'border-slate-200 bg-slate-50/40',
    headerClass: 'border-b border-slate-200 bg-slate-100/70',
    badgeClass: 'text-slate-800',
  },
];

export function RiskAssessmentView({ brief, onInspectSource }: RiskAssessmentViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [selectedRiskId, setSelectedRiskId] = useState<string | null>(null);

  const assessment = useMemo(() => buildRiskAssessment(brief), [brief]);
  const heatmap = useMemo(() => buildComplianceGapHeatmap(brief), [brief]);

  const visibleItems = assessment.items.filter(
    (item) => categoryFilter === 'All' || item.category === categoryFilter,
  );

  const selectedRisk: RiskItem | null =
    visibleItems.find((item) => item.id === selectedRiskId) || visibleItems[0] || null;

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="heading-risk-assessment"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
              <h2 id="heading-risk-assessment" className="text-base font-semibold text-slate-900">
                Cross-Border Risk Assessment — {brief.home.countryName} → {brief.target.countryName} ({brief.sector})
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              2×2 Impact vs. Probability matrix and Compliance Gap Heatmap generated live from {brief.home.fileName} &amp; {brief.target.fileName}
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
            {(['All', 'Regulatory', 'Tax', 'Operational'] as const).map((cat) => {
              const count =
                cat === 'All' ? assessment.items.length : assessment.countsByCategory[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`${BTN_FILTER} ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 text-sm">
          <div className="bg-white p-4 sm:p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Corridor Risk Index</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
              {assessment.overallScore}/100{' '}
              <span
                className={`text-xs font-sans font-semibold ml-1 ${
                  assessment.riskTier === 'Elevated'
                    ? 'text-red-700'
                    : assessment.riskTier === 'Moderate'
                      ? 'text-amber-800'
                      : 'text-emerald-800'
                }`}
              >
                ({assessment.riskTier})
              </span>
            </p>
          </div>

          <div className="bg-white p-4 sm:p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Critical (High × High)</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-red-700">
              {assessment.countsByQuadrant['high-impact-high-prob']}
            </p>
            <p className="text-[11px] text-slate-500">Immediate mitigation before filing</p>
          </div>

          <div className="bg-white p-4 sm:p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Timeline Bottlenecks</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
              {heatmap.criticalBottleneckCount}{' '}
              <span className="text-xs font-sans font-normal text-slate-500">
                of {heatmap.items.length} steps
              </span>
            </p>
            <p className="text-[11px] text-slate-500">
              Avg timeline risk score: {heatmap.averageTimelineRisk}/100
            </p>
          </div>

          <div className="bg-white p-4 sm:p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Operational Risks</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
              {assessment.countsByCategory.Operational}
            </p>
            <p className="text-[11px] text-slate-500">Trade blocs, customs &amp; language</p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="heading-risk-matrix"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 id="heading-risk-matrix" className="text-sm font-semibold text-slate-900">
              2×2 Impact vs. Probability Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Y-axis: Impact (High top → Low bottom) · X-axis: Probability (Low left → High right)
            </p>
          </div>
          <div className="hidden md:flex items-center gap-4 text-[11px] font-mono text-slate-500">
            <span>← Low Probability</span>
            <span>High Probability →</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUADRANTS.map((quad) => {
            const quadItems = visibleItems.filter((item) => item.quadrant === quad.id);
            return (
              <div
                key={quad.id}
                className={`border rounded-xl overflow-hidden flex flex-col ${quad.containerClass}`}
              >
                <div className={`px-4 py-3 flex items-center justify-between gap-2 ${quad.headerClass}`}>
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold ${quad.badgeClass}`}>{quad.title}</p>
                    <p className="text-[11px] text-slate-600 truncate">{quad.actionHint}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 bg-white/80 border border-slate-200 rounded px-2 py-0.5 shrink-0 tabular-nums">
                    {quadItems.length}
                  </span>
                </div>

                <div className="p-3 sm:p-4 space-y-2.5 flex-1">
                  {quadItems.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      No {categoryFilter === 'All' ? '' : `${categoryFilter.toLowerCase()} `}risks in this quadrant.
                    </div>
                  ) : (
                    quadItems.map((item) => {
                      const active = selectedRisk?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedRiskId(item.id)}
                          className={`w-full text-left p-3 bg-white rounded-lg border transition-colors cursor-pointer space-y-1.5 ${
                            active
                              ? 'border-emerald-700 ring-1 ring-emerald-700 shadow-xs'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                              <RiskCategoryIcon category={item.category} />
                              <span>{item.category}</span>
                            </span>
                            <span className="font-mono text-slate-400">
                              {item.source.file} · L{item.source.line}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-900 leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                            {item.summary}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {selectedRisk && (
          <div className="mt-2 p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <RiskCategoryIcon category={selectedRisk.category} />
                <span className="font-semibold text-slate-900">{selectedRisk.category} Risk</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono text-slate-600 uppercase">
                  Impact: {selectedRisk.impact} / Prob: {selectedRisk.probability}
                </span>
              </div>
              <h4 className="text-sm font-semibold text-slate-900">{selectedRisk.title}</h4>
              <p className="text-xs text-slate-700 leading-relaxed">{selectedRisk.summary}</p>
              <p className="text-xs text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
                <strong className="font-semibold">Recommended Mitigation:</strong>{' '}
                {selectedRisk.mitigation}
              </p>
            </div>
            <div className="shrink-0 self-start lg:self-center">
              <SourceTag source={selectedRisk.source} onInspect={onInspectSource} />
            </div>
          </div>
        )}
      </section>

      <ComplianceGapHeatmap
        heatmap={heatmap}
        categoryFilter={categoryFilter}
        onInspectSource={onInspectSource}
      />

      <RiskRegisterSection visibleItems={visibleItems} onInspectSource={onInspectSource} />
    </div>
  );
}
