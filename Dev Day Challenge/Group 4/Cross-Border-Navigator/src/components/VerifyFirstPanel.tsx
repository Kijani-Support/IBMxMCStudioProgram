import { useEffect, useState } from 'react';
import { ShieldAlert, AlertTriangle, Info, CheckCircle2, Circle } from 'lucide-react';
import { FlagSeverity, SectorName, SourceRef, VerifyFlag } from '../lib/types';
import { SourceTag } from './SourceTag';
import { BTN_COMPACT_EMERALD, BTN_COMPACT_OUTLINE, BTN_FILTER } from './uiButton';

export interface VerifiedFlagEntry {
  verified: boolean;
  note: string;
}

interface VerifyFirstPanelProps {
  homeId: string;
  targetId: string;
  flags: VerifyFlag[];
  activeSector: SectorName;
  onInspectSource: (source: SourceRef) => void;
}

export function VerifyFirstPanel({
  homeId,
  targetId,
  flags,
  activeSector,
  onInspectSource,
}: VerifyFirstPanelProps) {
  const [scopeFilter, setScopeFilter] = useState<'relevant' | 'all'>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | FlagSeverity>('all');
  const [hideVerified, setHideVerified] = useState(false);
  const storageKey = `cbn-verified:${homeId}:${targetId}`;
  const [verifiedMap, setVerifiedMap] = useState<Record<string, VerifiedFlagEntry>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setVerifiedMap(saved ? (JSON.parse(saved) as Record<string, VerifiedFlagEntry>) : {});
    } catch {
      setVerifiedMap({});
    }
  }, [storageKey]);

  const updateVerifiedEntry = (flagId: string, patch: Partial<VerifiedFlagEntry>) => {
    setVerifiedMap((prev) => {
      const current = prev[flagId] || { verified: false, note: '' };
      const next = {
        ...prev,
        [flagId]: { ...current, ...patch },
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const verifiedCount = flags.filter((f) => verifiedMap[f.id]?.verified).length;

  const visibleFlags = flags.filter((flag) => {
    if (scopeFilter === 'relevant' && flag.sectorScope !== 'All' && flag.sectorScope !== activeSector) {
      return false;
    }
    if (severityFilter !== 'all' && flag.severity !== severityFilter) {
      return false;
    }
    if (hideVerified && verifiedMap[flag.id]?.verified) {
      return false;
    }
    return true;
  });

  const criticalCount = flags.filter((f) => f.severity === 'critical').length;
  const warningCount = flags.filter((f) => f.severity === 'warning').length;
  const infoCount = flags.filter((f) => f.severity === 'info').length;

  return (
    <section
      id="verify-first"
      aria-labelledby="heading-verify-first"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
            <h2 id="heading-verify-first" className="text-base font-semibold text-slate-900">
              06. &ldquo;Verify First&rdquo; Flags — Automated Dossier Audit
            </h2>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            {flags.length} discrepancies detected across source markdown ({criticalCount} critical · {warningCount} verify · {infoCount} notes) ·{' '}
            <span className="font-medium text-emerald-800">{verifiedCount}/{flags.length} verified by team</span>
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {/* Scope segmented control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto">
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`min-h-[34px] sm:min-h-[30px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                scopeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({flags.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('relevant')}
              className={`min-h-[34px] sm:min-h-[30px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                scopeFilter === 'relevant'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeSector} &amp; Global
            </button>
          </div>

          {/* Severity segmented control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto">
            {(['all', 'critical', 'warning', 'info'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`min-h-[34px] sm:min-h-[30px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                  severityFilter === sev
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sev === 'all'
                  ? 'All'
                  : sev === 'critical'
                    ? 'Critical'
                    : sev === 'warning'
                      ? 'Verify'
                      : 'Notes'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHideVerified((prev) => !prev)}
            className={`${BTN_FILTER} ${
              hideVerified
                ? 'bg-emerald-50 border-emerald-700 text-emerald-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {hideVerified ? 'Showing Open Only' : 'Hide Verified'}
          </button>
        </div>
      </div>

      {visibleFlags.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          No flags match the current filter selection.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {visibleFlags.map((flag) => {
            const entry = verifiedMap[flag.id] || { verified: false, note: '' };
            return (
              <article
                key={flag.id}
                className={`p-4 sm:p-6 space-y-2.5 transition-colors ${
                  entry.verified ? 'bg-emerald-50/30' : 'hover:bg-slate-50/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {flag.severity === 'critical' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        Critical Error
                      </span>
                    ) : flag.severity === 'warning' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Verify Authority
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Info className="w-3.5 h-3.5" aria-hidden="true" />
                        Template Note
                      </span>
                    )}
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-medium text-slate-800">{flag.country}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500">
                      {flag.sectorScope === 'All' ? 'Cross-sector' : flag.sectorScope}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <SourceTag source={flag.source} onInspect={onInspectSource} />
                    <button
                      type="button"
                      onClick={() =>
                        updateVerifiedEntry(flag.id, { verified: !entry.verified })
                      }
                      className={`no-print ${entry.verified ? BTN_COMPACT_EMERALD : BTN_COMPACT_OUTLINE}`}
                    >
                      {entry.verified ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      )}
                      <span>{entry.verified ? 'Verified' : 'Mark Verified'}</span>
                    </button>
                  </div>
                </div>

                <h3
                  className={`text-sm font-semibold ${
                    entry.verified ? 'text-slate-600 line-through' : 'text-slate-900'
                  }`}
                >
                  {flag.title}
                </h3>

                <p className="text-sm text-slate-700 leading-relaxed">{flag.explanation}</p>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <p className="text-slate-600">
                    <strong className="font-semibold text-slate-800">Founder action:</strong>{' '}
                    {flag.recommendation}
                  </p>
                </div>

                <p className="font-mono text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded px-3 py-1.5 overflow-x-auto">
                  Line {flag.source.line}: {flag.source.quote}
                </p>

                <div className="no-print pt-1">
                  <input
                    type="text"
                    value={entry.note}
                    onChange={(e) => updateVerifiedEntry(flag.id, { note: e.target.value })}
                    placeholder="Add counsel verification note (e.g., confirmed statutory agency, fee, or filing date)..."
                    aria-label={`Verification note for ${flag.title}`}
                    className="w-full h-8 px-3 bg-white border border-slate-200 rounded-md text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-700 focus:border-emerald-700"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
