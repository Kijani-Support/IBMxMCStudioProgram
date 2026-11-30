import { useMemo, useState } from 'react';
import { Clock, Layers } from 'lucide-react';
import { buildRegulatoryTimeline, TimelineMilestone } from '../lib/riskAndTimeline';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';
import { BTN_FILTER } from './uiButton';

interface RegulatoryTimelineProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

type CategoryFilter = 'All' | TimelineMilestone['category'];

const CATEGORY_BAR_COLORS: Record<TimelineMilestone['category'], string> = {
  'Entity & Legal': 'bg-slate-800',
  'Central Bank & Tax': 'bg-emerald-800',
  'Data Protection': 'bg-amber-700',
  'Sector & Border': 'bg-emerald-600',
};

export function RegulatoryTimeline({ brief, onInspectSource }: RegulatoryTimelineProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const timeline = useMemo(() => buildRegulatoryTimeline(brief), [brief]);

  const categories: CategoryFilter[] = [
    'All',
    'Entity & Legal',
    'Central Bank & Tax',
    'Data Protection',
    'Sector & Border',
  ];

  const visibleMilestones = timeline.milestones.filter(
    (m) => categoryFilter === 'All' || m.category === categoryFilter,
  );

  const weeks = Array.from({ length: timeline.totalWeeks }, (_, i) => i + 1);
  const activeMilestone =
    visibleMilestones.find((m) => m.id === selectedId) || visibleMilestones[0] || null;

  return (
    <section
      id="regulatory-timeline"
      aria-labelledby="heading-regulatory-timeline"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid"
    >
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-regulatory-timeline" className="text-base font-semibold text-slate-900">
              Regulatory Timeline Visualizer — {brief.target.countryName} ({brief.sector})
            </h2>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            {timeline.criticalPathLabel} · Estimated planning baseline from {brief.home.fileName} &amp; {brief.target.fileName}
          </p>
        </div>

        <div className="no-print flex items-center gap-1.5 overflow-x-auto sm:flex-wrap xl:shrink-0 pb-0.5 sm:pb-0">
          {categories.map((cat) => (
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
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          {(['Entity & Legal', 'Central Bank & Tax', 'Data Protection', 'Sector & Border'] as const).map(
            (cat) => (
              <span key={cat} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-xs ${CATEGORY_BAR_COLORS[cat]}`} aria-hidden="true" />
                <span>{cat}</span>
              </span>
            ),
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Click any milestone bar to inspect dependencies &amp; dossier citation</span>
        </span>
      </div>

      {/* Desktop & Tablet Gantt Timeline */}
      <div className="hidden md:block overflow-x-auto">
        <div className="min-w-[740px]">
          {/* Week Scale Header */}
          <div className="grid grid-cols-[260px_1fr] border-b border-slate-200 bg-slate-50/40 text-[11px] font-mono text-slate-500">
            <div className="py-2.5 px-6 font-sans font-medium text-slate-600">
              Compliance Workstream
            </div>
            <div
              className="grid divide-x divide-slate-200/70"
              style={{ gridTemplateColumns: `repeat(${timeline.totalWeeks}, minmax(0, 1fr))` }}
            >
              {weeks.map((w) => (
                <div key={w} className="py-2.5 text-center tabular-nums">
                  W{w}
                </div>
              ))}
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-slate-200">
            {visibleMilestones.map((m) => {
              const isSelected = activeMilestone?.id === m.id;
              const leftPct = ((m.startWeek - 1) / timeline.totalWeeks) * 100;
              const widthPct = (m.durationWeeks / timeline.totalWeeks) * 100;

              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={`grid grid-cols-[260px_1fr] items-center transition-colors cursor-pointer ${
                    isSelected ? 'bg-emerald-50/40' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="py-3 px-6 pr-3 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate" title={m.title}>
                      {m.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate" title={m.authority}>
                      {m.authority}
                    </p>
                  </div>

                  <div className="relative h-12 flex items-center px-1">
                    {/* Subtle week gridlines */}
                    <div
                      className="absolute inset-0 grid divide-x divide-slate-100 pointer-events-none"
                      style={{ gridTemplateColumns: `repeat(${timeline.totalWeeks}, minmax(0, 1fr))` }}
                    >
                      {weeks.map((w) => (
                        <div key={w} />
                      ))}
                    </div>

                    {/* Gantt Bar */}
                    <div
                      className={`relative z-10 h-7 rounded-md px-2.5 flex items-center justify-between text-[11px] font-mono text-white shadow-2xs transition-opacity ${
                        CATEGORY_BAR_COLORS[m.category]
                      } ${isSelected ? 'ring-2 ring-offset-1 ring-emerald-700' : 'opacity-95 hover:opacity-100'}`}
                      style={{
                        marginLeft: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                    >
                      <span className="truncate font-medium">
                        W{m.startWeek}–W{m.endWeek}
                      </span>
                      <span className="ml-1.5 opacity-85 shrink-0 tabular-nums">
                        {m.durationWeeks}w
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Stacked Timeline (< md) */}
      <div className="md:hidden divide-y divide-slate-200">
        {visibleMilestones.map((m) => {
          const isSelected = activeMilestone?.id === m.id;
          const leftPct = ((m.startWeek - 1) / timeline.totalWeeks) * 100;
          const widthPct = (m.durationWeeks / timeline.totalWeeks) * 100;

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`w-full p-4 text-left space-y-2 transition-colors cursor-pointer ${
                isSelected ? 'bg-emerald-50/40' : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">{m.title}</p>
                  <p className="text-[11px] text-slate-500">{m.authority}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 whitespace-nowrap shrink-0 tabular-nums">
                  W{m.startWeek}–W{m.endWeek} ({m.durationWeeks}w)
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
                <div
                  className={`h-full rounded-full ${CATEGORY_BAR_COLORS[m.category]}`}
                  style={{ marginLeft: `${leftPct}%`, width: `${widthPct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Milestone Detail Strip */}
      {activeMilestone && (
        <div className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">{activeMilestone.title}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-emerald-900 font-medium tabular-nums">
                Weeks {activeMilestone.startWeek}–{activeMilestone.endWeek} ({activeMilestone.durationWeeks} weeks)
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-600">
                {activeMilestone.parallelizable ? 'Parallelizable track' : 'Sequential prerequisite'}
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              <strong className="font-medium text-slate-800">Dependency:</strong> {activeMilestone.dependency}.{' '}
              {activeMilestone.notes}
            </p>
          </div>

          <div className="shrink-0">
            <SourceTag source={activeMilestone.source} onInspect={onInspectSource} />
          </div>
        </div>
      )}
    </section>
  );
}
