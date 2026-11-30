import { useMemo, useState } from 'react';
import { Calendar, Check, Download, Bell } from 'lucide-react';
import {
  buildComplianceCalendar,
  ComplianceCadence,
  ComplianceDeadlineEvent,
  generateComplianceIcs,
} from '../lib/complianceCalendar';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';
import { BTN_COMPACT_OUTLINE, BTN_FILTER, BTN_PRIMARY_DARK } from './uiButton';

interface ComplianceCalendarProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

type CadenceFilter = 'All' | ComplianceCadence;

export function ComplianceCalendar({ brief, onInspectSource }: ComplianceCalendarProps) {
  const [cadenceFilter, setCadenceFilter] = useState<CadenceFilter>('All');
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const events = useMemo(() => buildComplianceCalendar(brief), [brief]);
  const visibleEvents = events.filter(
    (ev) => cadenceFilter === 'All' || ev.cadence === cadenceFilter,
  );

  /**
   * Exports either an individual regulatory reporting deadline or a collection
   * of deadlines into an RFC 5545 .ics file compatible with Google Calendar and Outlook.
   */
  const exportDeadlinesToIcs = (
    targetEvents: ComplianceDeadlineEvent | ComplianceDeadlineEvent[],
    customFileName?: string,
  ) => {
    const items = Array.isArray(targetEvents) ? targetEvents : [targetEvents];
    if (items.length === 0) return;

    const sectorSlug = brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const defaultName =
      items.length === 1
        ? `${items[0].id}-${sectorSlug}.ics`
        : `compliance-calendar-${brief.target.id}-${sectorSlug}.ics`;

    const icsContent = generateComplianceIcs(brief, items);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = customFileName || defaultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    const marker = items.length === 1 ? items[0].id : 'all';
    setDownloadedId(marker);
    window.setTimeout(() => {
      setDownloadedId((curr) => (curr === marker ? null : curr));
    }, 2000);
  };

  const handleExportAll = () => {
    exportDeadlinesToIcs(events);
  };

  const handleExportFiltered = () => {
    const sectorSlug = brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const cadenceSlug = cadenceFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    exportDeadlinesToIcs(
      visibleEvents,
      `compliance-calendar-${brief.target.id}-${sectorSlug}-${cadenceSlug}.ics`,
    );
  };

  const handleExportSingle = (ev: ComplianceDeadlineEvent) => {
    exportDeadlinesToIcs(ev);
  };

  const cadences: CadenceFilter[] = ['All', 'Monthly', 'Quarterly', 'Semi-Annual', 'Annual'];

  return (
    <section
      id="compliance-calendar"
      aria-labelledby="heading-compliance-calendar"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid"
    >
      {/* Header */}
      <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-compliance-calendar" className="text-base font-semibold text-slate-900">
              Compliance Calendar &amp; Filing Deadlines — {brief.target.countryName} ({brief.sector})
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Upcoming recurring statutory returns, tax filings, and license renewals parsed from {brief.target.fileName} with 7–21 day calendar reminders
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {cadenceFilter !== 'All' && visibleEvents.length > 0 && (
            <button
              type="button"
              onClick={handleExportFiltered}
              className={`${BTN_COMPACT_OUTLINE} w-full sm:w-auto`}
              data-testid="export-filtered-ics"
            >
              <Download className="w-3.5 h-3.5 text-emerald-800" aria-hidden="true" />
              <span>Export {cadenceFilter} ({visibleEvents.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportAll}
            disabled={events.length === 0}
            className={`${BTN_PRIMARY_DARK} w-full sm:w-auto`}
            data-testid="export-all-ics"
          >
            {downloadedId === 'all' ? (
              <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {downloadedId === 'all'
                ? 'Exported All (.ics)'
                : `Export All Deadlines (${events.length}) (.ics)`}
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
          {cadences.map((cad) => {
            const count =
              cad === 'All' ? events.length : events.filter((e) => e.cadence === cad).length;
            const active = cadenceFilter === cad;
            return (
              <button
                key={cad}
                type="button"
                onClick={() => setCadenceFilter(cad)}
                className={`${BTN_FILTER} ${
                  active
                    ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {cad} ({count})
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          RFC 5545 .ics · Google Calendar &amp; Outlook compatible
        </span>
      </div>

      {/* Deadline Rows */}
      <div className="divide-y divide-slate-200" data-testid="compliance-calendar-list">
        {visibleEvents.map((ev) => {
          const isDownloaded = downloadedId === ev.id;
          return (
            <div
              key={ev.id}
              className="p-4 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                <div className="w-full sm:w-24 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex sm:block items-center justify-between sm:text-center font-mono">
                  <p className="text-[11px] font-semibold text-emerald-900 uppercase">
                    {ev.cadence}
                  </p>
                  <p className="text-xs font-semibold text-slate-900 tabular-nums sm:mt-0.5">
                    {ev.dueDisplay}
                  </p>
                </div>

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-800">{ev.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.authority}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
                      <Bell className="w-3 h-3 text-amber-700" aria-hidden="true" />
                      {ev.preparationLeadDays}d lead alert
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{ev.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ev.summary}</p>
                </div>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-center">
                <SourceTag source={ev.source} onInspect={onInspectSource} compact />
                <button
                  type="button"
                  onClick={() => handleExportSingle(ev)}
                  aria-label={`Download ${ev.title} (.ics)`}
                  data-testid={`download-ics-${ev.id}`}
                  className={BTN_COMPACT_OUTLINE}
                >
                  {isDownloaded ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-emerald-800" aria-hidden="true" />
                  )}
                  <span>{isDownloaded ? 'Downloaded (.ics)' : 'Download (.ics)'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
