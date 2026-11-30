import { useState } from 'react';
import { Clock, Flame } from 'lucide-react';
import {
  ComplianceGapDifficulty,
  ComplianceGapDurationBucket,
  ComplianceGapHeatmapResult,
  ComplianceGapItem,
  RiskCategory,
} from '../lib/riskAndTimeline';
import { SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';

interface ComplianceGapHeatmapProps {
  heatmap: ComplianceGapHeatmapResult;
  categoryFilter: 'All' | RiskCategory;
  onInspectSource: (source: SourceRef) => void;
}

const DIFFICULTY_ROWS: {
  key: ComplianceGapDifficulty;
  label: string;
  hint: string;
}[] = [
  { key: 'High', label: 'High Difficulty', hint: 'Critical flags, licensing or unnamed authority' },
  { key: 'Moderate', label: 'Moderate Difficulty', hint: 'Standard statutory filings & FX/tax setup' },
  { key: 'Low', label: 'Low Difficulty', hint: 'Shared language, bloc or central bank rules' },
];

const DURATION_COLS: {
  key: ComplianceGapDurationBucket;
  label: string;
  rangeLabel: string;
}[] = [
  { key: 'fast', label: 'Fast Track', rangeLabel: '1–2 weeks' },
  { key: 'medium', label: 'Standard Lead', rangeLabel: '3–4 weeks' },
  { key: 'extended', label: 'Extended Bottleneck', rangeLabel: '5+ weeks' },
];

function getHeatmapCellStyle(
  difficulty: ComplianceGapDifficulty,
  bucket: ComplianceGapDurationBucket,
): {
  levelLabel: ComplianceGapItem['bottleneckLevel'];
  cellClass: string;
  headerTextClass: string;
  scoreTextClass: string;
} {
  if (difficulty === 'High' && bucket === 'extended') {
    return {
      levelLabel: 'Critical Bottleneck',
      cellClass: 'bg-red-100/75 border-red-300',
      headerTextClass: 'text-red-900',
      scoreTextClass: 'text-red-800',
    };
  }
  if (
    (difficulty === 'High' && bucket === 'medium') ||
    (difficulty === 'Moderate' && bucket === 'extended')
  ) {
    return {
      levelLabel: 'Critical Bottleneck',
      cellClass: 'bg-red-50/90 border-red-200',
      headerTextClass: 'text-red-900',
      scoreTextClass: 'text-red-700',
    };
  }
  if (
    (difficulty === 'High' && bucket === 'fast') ||
    (difficulty === 'Moderate' && bucket === 'medium') ||
    (difficulty === 'Low' && bucket === 'extended')
  ) {
    return {
      levelLabel: 'Elevated Delay',
      cellClass: 'bg-amber-50/85 border-amber-200',
      headerTextClass: 'text-amber-900',
      scoreTextClass: 'text-amber-800',
    };
  }
  if (difficulty === 'Moderate' || bucket === 'medium') {
    return {
      levelLabel: 'Moderate Friction',
      cellClass: 'bg-slate-50/90 border-slate-200',
      headerTextClass: 'text-slate-800',
      scoreTextClass: 'text-slate-700',
    };
  }
  return {
    levelLabel: 'Low Friction',
    cellClass: 'bg-emerald-50/75 border-emerald-200',
    headerTextClass: 'text-emerald-900',
    scoreTextClass: 'text-emerald-800',
  };
}

export function ComplianceGapHeatmap({
  heatmap,
  categoryFilter,
  onInspectSource,
}: ComplianceGapHeatmapProps) {
  const [bottleneckOnly, setBottleneckOnly] = useState(false);
  const [selectedGapId, setSelectedGapId] = useState<string | null>(null);

  const visibleGapItems = heatmap.items.filter((item) => {
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    const matchesBottleneck =
      !bottleneckOnly ||
      item.bottleneckLevel === 'Critical Bottleneck' ||
      item.bottleneckLevel === 'Elevated Delay';
    return matchesCategory && matchesBottleneck;
  });

  const selectedGap: ComplianceGapItem | null =
    visibleGapItems.find((item) => item.id === selectedGapId) || visibleGapItems[0] || null;

  return (
    <section
      aria-labelledby="heading-compliance-heatmap"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
            <h3 id="heading-compliance-heatmap" className="text-sm font-semibold text-slate-900">
              Compliance Gap Heatmap — Difficulty vs. Time-to-Completion
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Color-coded matrix ranking compliance steps by regulatory difficulty and estimated weeks to complete so founders tackle schedule bottlenecks first
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setBottleneckOnly(false)}
            className={`min-h-[34px] sm:min-h-[30px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
              !bottleneckOnly ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Steps ({heatmap.items.filter((i) => categoryFilter === 'All' || i.category === categoryFilter).length})
          </button>
          <button
            type="button"
            onClick={() => setBottleneckOnly(true)}
            className={`min-h-[34px] sm:min-h-[30px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
              bottleneckOnly ? 'bg-white text-red-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Priority Bottlenecks
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-red-200 border border-red-400 inline-block" aria-hidden="true" />
            <span className="font-medium text-red-900">Critical Bottleneck</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-amber-100 border border-amber-300 inline-block" aria-hidden="true" />
            <span className="font-medium text-amber-900">Elevated Delay</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-slate-100 border border-slate-300 inline-block" aria-hidden="true" />
            <span className="font-medium text-slate-800">Moderate Friction</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-emerald-100 border border-emerald-300 inline-block" aria-hidden="true" />
            <span className="font-medium text-emerald-900">Low Friction</span>
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Top launch threat:{' '}
          {heatmap.topBottlenecks[0]
            ? `#1 (${heatmap.topBottlenecks[0].durationWeeks}w · ${heatmap.topBottlenecks[0].timelineRiskScore}/100)`
            : '—'}
        </span>
      </div>

      <div className="hidden md:grid md:grid-cols-[148px_repeat(3,minmax(0,1fr))] gap-3 items-end">
        <div className="text-[11px] font-mono text-slate-500 pb-1">
          Difficulty ↓ / Lead Time →
        </div>
        {DURATION_COLS.map((col) => (
          <div
            key={col.key}
            className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
          >
            <span className="text-xs font-semibold text-slate-900">{col.label}</span>
            <span className="font-mono text-[11px] text-slate-600 tabular-nums">
              {col.rangeLabel}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-3" data-testid="compliance-gap-heatmap">
        {DIFFICULTY_ROWS.map((row) => (
          <div
            key={row.key}
            className="grid grid-cols-1 md:grid-cols-[148px_repeat(3,minmax(0,1fr))] gap-3 items-stretch"
          >
            <div className="px-3 py-2.5 md:pt-3.5 rounded-lg bg-slate-50 border border-slate-200 flex md:flex-col justify-between md:justify-start gap-1">
              <span className="text-xs font-semibold text-slate-900">{row.label}</span>
              <span className="text-[11px] text-slate-500 leading-snug">{row.hint}</span>
            </div>

            {DURATION_COLS.map((col) => {
              const cellItems = visibleGapItems.filter(
                (item) => item.difficulty === row.key && item.durationBucket === col.key,
              );
              const style = getHeatmapCellStyle(row.key, col.key);

              return (
                <div
                  key={`${row.key}-${col.key}`}
                  className={`rounded-lg border p-3 flex flex-col gap-2.5 min-h-[108px] ${style.cellClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className={`text-[11px] font-semibold block truncate ${style.headerTextClass}`}>
                        {style.levelLabel}
                      </span>
                      <span className="md:hidden text-[11px] font-mono text-slate-600">
                        {col.label} ({col.rangeLabel})
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-800 bg-white/85 border border-slate-200/80 rounded px-1.5 py-0.5 tabular-nums shrink-0">
                      {cellItems.length}
                    </span>
                  </div>

                  {cellItems.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center py-3 text-[11px] text-slate-500">
                      No steps in cell
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {cellItems.map((gap) => {
                        const isSelected = selectedGap?.id === gap.id;
                        return (
                          <button
                            key={gap.id}
                            type="button"
                            onClick={() => setSelectedGapId(gap.id)}
                            className={`w-full text-left p-2.5 rounded-md bg-white border transition-colors cursor-pointer space-y-1 ${
                              isSelected
                                ? 'border-slate-900 ring-1 ring-slate-900 shadow-xs'
                                : 'border-slate-200/90 hover:border-slate-400'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className={`font-mono font-semibold tabular-nums ${style.scoreTextClass}`}>
                                Priority #{gap.priorityRank} · {gap.timelineRiskScore}/100
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono text-slate-600 tabular-nums shrink-0">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                {gap.durationWeeks}w
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-900 leading-snug line-clamp-2">
                              {gap.title}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {gap.category} · {gap.authority}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {selectedGap && (
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                Priority #{selectedGap.priorityRank}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-semibold text-slate-800">{selectedGap.bottleneckLevel}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {selectedGap.difficulty} Difficulty · Weeks {selectedGap.startWeek}–{selectedGap.endWeek} ({selectedGap.durationWeeks}w)
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-700 tabular-nums">
                Risk Score {selectedGap.timelineRiskScore}/100
              </span>
            </div>
            <h4 className="text-sm font-semibold text-slate-900">{selectedGap.title}</h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              <strong className="font-medium text-slate-900">Timeline Driver:</strong>{' '}
              {selectedGap.gapReason}
            </p>
            <p className="text-xs text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
              <strong className="font-semibold">Founder Priority Action ({selectedGap.authority}):</strong>{' '}
              {selectedGap.priorityAction}
            </p>
          </div>
          <div className="shrink-0 self-start lg:self-center">
            <SourceTag source={selectedGap.source} onInspect={onInspectSource} />
          </div>
        </div>
      )}
    </section>
  );
}
