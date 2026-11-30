import { useEffect, useMemo, useState } from 'react';
import { FileCheck2, Download, CheckCircle2, Clock, Circle } from 'lucide-react';
import { buildRequiredDocuments, RequiredDocumentItem } from '../lib/founderPlaybook';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';
import { StakeholderMatrix } from './StakeholderMatrix';
import { BTN_FILTER, BTN_SECONDARY } from './uiButton';

type DocStatus = 'needed' | 'in-progress' | 'ready';

interface DocumentsNeededViewProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

export function DocumentsNeededView({ brief, onInspectSource }: DocumentsNeededViewProps) {
  const storageKey = `cbn-docs:${brief.home.id}:${brief.target.id}:${brief.sector}`;
  const documents = useMemo(() => buildRequiredDocuments(brief), [brief]);

  const [statusMap, setStatusMap] = useState<Record<string, DocStatus>>({});
  const [categoryFilter, setCategoryFilter] = useState<'All' | RequiredDocumentItem['category']>('All');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setStatusMap(saved ? (JSON.parse(saved) as Record<string, DocStatus>) : {});
    } catch {
      setStatusMap({});
    }
  }, [storageKey]);

  const updateStatus = (docId: string, next: DocStatus) => {
    setStatusMap((prev) => {
      const updated = { ...prev, [docId]: next };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  };

  const categories: Array<'All' | RequiredDocumentItem['category']> = [
    'All',
    'Corporate & Investment',
    'Tax & FX Banking',
    'Sector & Border Permits',
    'Language & Translation',
    'Data Protection & Security',
  ];

  const readyCount = documents.filter((d) => statusMap[d.id] === 'ready').length;
  const inProgressCount = documents.filter((d) => statusMap[d.id] === 'in-progress').length;
  const progressPct = documents.length > 0 ? Math.round((readyCount / documents.length) * 100) : 0;

  const visibleDocs = documents.filter(
    (d) => categoryFilter === 'All' || d.category === categoryFilter,
  );

  const handleExportDocuments = () => {
    const lines = [
      `# Required Launch Documents: ${brief.home.countryName} → ${brief.target.countryName} (${brief.sector})`,
      ``,
      `Progress: ${readyCount}/${documents.length} ready (${progressPct}%)`,
      ``,
      ...documents.map((d) => {
        const st = statusMap[d.id] || 'needed';
        const mark = st === 'ready' ? 'x' : ' ';
        return `- [${mark}] **${d.title}** (${d.category} · ${st.toUpperCase()})\n  - Issuing Authority: ${d.issuingAuthority}\n  - Purpose: ${d.purpose}\n  - Source: ${d.source.file} ${d.source.section} L${d.source.line}`;
      }),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `documents-needed-${brief.home.id}-to-${brief.target.id}-${brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="heading-documents-needed"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
              <h2 id="heading-documents-needed" className="text-base font-semibold text-slate-900">
                Founder Document Pack &amp; Readiness Tracker ({brief.target.countryName})
              </h2>
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              {documents.length} required filings &amp; border documents derived from {brief.home.fileName} &amp; {brief.target.fileName} · {readyCount} ready · {inProgressCount} in progress
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 w-full lg:w-auto">
            <div className="sm:text-right font-mono tabular-nums">
              <p className="text-sm font-semibold text-slate-900">{progressPct}% Ready</p>
              <div className="w-full sm:w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-emerald-700 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportDocuments}
              className={`${BTN_SECONDARY} w-full sm:w-auto`}
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Pack (.md)</span>
            </button>
          </div>
        </div>

        {/* Category Filter */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap">
          {categories.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`${BTN_FILTER} ${
                  active
                    ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-slate-200">
          {visibleDocs.map((doc) => {
            const status = statusMap[doc.id] || 'needed';
            return (
              <div
                key={doc.id}
                className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-emerald-900">{doc.category}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-600">{doc.issuingAuthority}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <SourceTag source={doc.source} onInspect={onInspectSource} compact />
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900">{doc.title}</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{doc.purpose}</p>
                  <p className="text-xs text-slate-500">Trigger: {doc.triggerReason}</p>
                </div>

                <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start">
                  <button
                    type="button"
                    onClick={() => updateStatus(doc.id, 'needed')}
                    className={`min-h-[36px] sm:min-h-[32px] px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                      status === 'needed'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Circle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Needed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(doc.id, 'in-progress')}
                    className={`min-h-[36px] sm:min-h-[32px] px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                      status === 'in-progress'
                        ? 'bg-white text-amber-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>In Progress</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(doc.id, 'ready')}
                    className={`min-h-[36px] sm:min-h-[32px] px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                      status === 'ready'
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Ready</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <StakeholderMatrix brief={brief} onInspectSource={onInspectSource} />
    </div>
  );
}

