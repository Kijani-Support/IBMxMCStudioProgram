import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  ShieldCheck,
  Download,
  CheckSquare,
  Square,
  FileCode2,
  CalendarClock,
} from 'lucide-react';
import {
  buildDynamicChecklistMarkdown,
  buildDynamicVulnerabilityMarkdown,
  buildPlaybookChecklistSections,
  buildSecurityAuditFindings,
} from '../lib/founderPlaybook';
import { buildLaunchRoadmap } from '../lib/marketComparison';
import { getBundledPlaybooks } from '../lib/bundledDossiers';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';
import { BTN_COMPACT_OUTLINE, BTN_PRIMARY_DARK, BTN_PRIMARY_EMERALD } from './uiButton';

interface PlaybookFile {
  fileName: string;
  rawMarkdown: string;
}

interface PlaybookAndSecurityViewProps {
  mode: 'checklist' | 'security';
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

function triggerMarkdownDownload(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function PlaybookAndSecurityView({
  mode,
  brief,
  onInspectSource,
}: PlaybookAndSecurityViewProps) {
  const checklistSections = useMemo(() => buildPlaybookChecklistSections(brief), [brief]);
  const securityFindings = useMemo(() => buildSecurityAuditFindings(brief), [brief]);
  const roadmapPhases = useMemo(() => buildLaunchRoadmap(brief), [brief]);
  const storageKey = `cbn-playbook:${brief.home.id}:${brief.target.id}:${brief.sector}`;

  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [savedTemplates, setSavedTemplates] = useState<PlaybookFile[]>([]);
  const [previewFile, setPreviewFile] = useState<PlaybookFile | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setCheckedMap(saved ? (JSON.parse(saved) as Record<string, boolean>) : {});
    } catch {
      setCheckedMap({});
    }
  }, [storageKey]);

  useEffect(() => {
    fetch('/api/playbooks')
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          return (await res.json()) as { playbooks?: PlaybookFile[] };
        }
        return { playbooks: getBundledPlaybooks() };
      })
      .then((data: { playbooks?: PlaybookFile[] }) => {
        if (Array.isArray(data.playbooks) && data.playbooks.length > 0) {
          setSavedTemplates(data.playbooks);
        } else {
          setSavedTemplates(getBundledPlaybooks());
        }
      })
      .catch(() => {
        setSavedTemplates(getBundledPlaybooks());
      });
  }, []);

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  if (mode === 'checklist') {
    const allItems = checklistSections.flatMap((s) => s.items);
    const doneCount = allItems.filter((it) => checkedMap[it.id]).length;

    return (
      <div className="space-y-6">
        <section
          aria-labelledby="heading-launch-roadmap"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
              <h2 id="heading-launch-roadmap" className="text-base font-semibold text-slate-900">
                8-Week Cross-Border Launch Sequence ({brief.home.countryName} → {brief.target.countryName})
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Sequenced by dependency: Diligence → Licensing → Border Go-Live
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {roadmapPhases.map((phase) => (
              <div key={phase.phase} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{phase.phase}</h3>
                  <span className="font-mono text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 whitespace-nowrap shrink-0">
                    {phase.window}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{phase.focus}</p>
                <ul className="space-y-1.5 pt-1">
                  {phase.tasks.map((task, idx) => (
                    <li key={idx} className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed">
                      <span className="font-mono text-emerald-800 font-semibold shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="heading-playbook-checklist"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <ClipboardCheck className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <h2 id="heading-playbook-checklist" className="text-base font-semibold text-slate-900">
                  Launch Checklist &amp; Architecture Guidelines — {brief.sector} ({brief.home.countryName} → {brief.target.countryName})
                </h2>
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                {doneCount} of {allItems.length} engineering, regulatory &amp; tax milestones checked · Built from project playbook template
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                triggerMarkdownDownload(
                  `checklist-${brief.home.id}-to-${brief.target.id}-${brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
                  buildDynamicChecklistMarkdown(brief),
                )
              }
              className={`${BTN_PRIMARY_EMERALD} w-full sm:w-auto`}
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Checklist &amp; Guidelines (.md)</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {checklistSections.map((sec) => (
              <div key={sec.title} className="p-4 sm:p-6 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">{sec.title}</h3>
                <ul className="space-y-3">
                  {sec.items.map((item) => {
                    const checked = Boolean(checkedMap[item.id]);
                    return (
                      <li key={item.id} className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          className="flex items-start gap-2.5 text-left text-sm cursor-pointer group"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-700 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <span className={checked ? 'line-through text-slate-400' : 'text-slate-700'}>
                            {item.text}
                          </span>
                        </button>
                        {item.source && (
                          <div className="shrink-0 pl-6 sm:pl-0">
                            <SourceTag source={item.source} onInspect={onInspectSource} compact />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {savedTemplates.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Project Reference Files (playbooks/*.md)
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {savedTemplates.length} markdown files on disk
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {savedTemplates.map((file) => (
                <button
                  key={file.fileName}
                  type="button"
                  onClick={() =>
                    setPreviewFile((curr) =>
                      curr?.fileName === file.fileName ? null : file,
                    )
                  }
                  className={BTN_COMPACT_OUTLINE}
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-800" aria-hidden="true" />
                  <span className="font-mono">{file.fileName}</span>
                </button>
              ))}
            </div>
            {previewFile && (
              <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-mono">
                  <span>playbooks/{previewFile.fileName}</span>
                  <button
                    type="button"
                    onClick={() => triggerMarkdownDownload(previewFile.fileName, previewFile.rawMarkdown)}
                    className="text-emerald-800 font-medium hover:underline cursor-pointer"
                  >
                    Download file
                  </button>
                </div>
                <pre className="p-4 bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto max-h-80 whitespace-pre-wrap">
                  {previewFile.rawMarkdown}
                </pre>
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="heading-security-audit"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-security-audit" className="text-base font-semibold text-slate-900">
              Vulnerability Test &amp; Security Recommendations — {brief.sector} ({brief.target.countryName})
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Pre-launch security, API/IDOR, secrets, and data-protection readiness modeled on the whitehacking assessment template
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            triggerMarkdownDownload(
              `vulnerability-audit-${brief.home.id}-to-${brief.target.id}-${brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
              buildDynamicVulnerabilityMarkdown(brief),
            )
          }
          className={`${BTN_PRIMARY_DARK} w-full sm:w-auto`}
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export Security Audit (.md)</span>
        </button>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden divide-y divide-slate-200 text-xs">
        {securityFindings.map((finding) => (
          <div key={finding.domain} className="p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">{finding.domain}</h3>
              <span
                className={`font-semibold shrink-0 ${
                  finding.severity === 'Critical'
                    ? 'text-red-700'
                    : finding.severity === 'High'
                      ? 'text-amber-700'
                      : 'text-slate-700'
                }`}
              >
                {finding.severity}
              </span>
            </div>
            <p className="font-medium text-slate-800">{finding.test}</p>
            <p className="text-slate-600 leading-relaxed">{finding.risk}</p>
            <p className="text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-2.5 leading-relaxed">
              <strong className="font-semibold text-slate-900">Fix:</strong> {finding.recommendation}
            </p>
          </div>
        ))}
      </div>

      {/* Tablet & Desktop Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[680px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
              <th className="py-3 px-6 w-52">Domain</th>
              <th className="py-3 px-4">Test Check</th>
              <th className="py-3 px-4 w-28">Severity</th>
              <th className="py-3 px-6">Observed Risk &amp; Recommendation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {securityFindings.map((finding) => (
              <tr key={finding.domain} className="align-top hover:bg-slate-50/50">
                <td className="py-4 px-6 font-semibold text-slate-900">{finding.domain}</td>
                <td className="py-4 px-4 text-slate-700">{finding.test}</td>
                <td className="py-4 px-4">
                  <span
                    className={`text-xs font-semibold ${
                      finding.severity === 'Critical'
                        ? 'text-red-700'
                        : finding.severity === 'High'
                          ? 'text-amber-700'
                          : 'text-slate-700'
                    }`}
                  >
                    {finding.severity}
                  </span>
                </td>
                <td className="py-4 px-6 space-y-1.5">
                  <p className="text-slate-700">{finding.risk}</p>
                  <p className="text-xs text-slate-600">
                    <strong className="font-semibold text-slate-800">Fix:</strong>{' '}
                    {finding.recommendation}
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
