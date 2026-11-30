import { useEffect, useMemo, useRef, useState } from 'react';
import { X, FileCode2, Search, RefreshCw, Database, WifiOff, AlertTriangle } from 'lucide-react';
import { CountryDossier, SourceRef, VerifyFlag } from '../lib/types';
import { describeSyncStatus, SyncOrigin } from '../lib/syncAndConnectivity';
import { BTN_ICON, BTN_SECONDARY } from './uiButton';

interface DossierDrawerProps {
  isOpen: boolean;
  dossiers: CountryDossier[];
  activeFile: string;
  homeFile?: string;
  targetFile?: string;
  highlightedSource: SourceRef | null;
  flags: VerifyFlag[];
  lastServerSyncAt: string | null;
  lastCachedAt: string | null;
  syncOrigin: SyncOrigin | null;
  isOnline: boolean;
  isSyncing: boolean;
  syncError: string | null;
  onManualRefreshSync: () => void;
  onSelectFile: (fileName: string) => void;
  onClose: () => void;
}

export function DossierDrawer({
  isOpen,
  dossiers,
  activeFile,
  homeFile,
  targetFile,
  highlightedSource,
  flags,
  lastServerSyncAt,
  lastCachedAt,
  syncOrigin,
  isOnline,
  isSyncing,
  syncError,
  onManualRefreshSync,
  onSelectFile,
  onClose,
}: DossierDrawerProps) {
  const [fileQuery, setFileQuery] = useState('');
  const [jumpLine, setJumpLine] = useState<number | null>(null);
  const highlightedLineRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (isOpen && highlightedSource && highlightedLineRef.current) {
      highlightedLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isOpen, highlightedSource]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    setJumpLine(null);
  }, [activeFile]);

  const current = dossiers.find((d) => d.fileName === activeFile) || dossiers[0];

  const lines = useMemo(() => (current ? current.rawMarkdown.split(/\r?\n/) : []), [current]);

  const sectionAnchors = useMemo(() => {
    const anchors: { label: string; line: number }[] = [];
    const defs = [
      { label: '§1 Overview', pattern: /^#*\s*1\.\s*Overview/i },
      { label: '§2 Central Bank', pattern: /^#*\s*2\.\s*Central bank/i },
      { label: '§3 Energy', pattern: /^#*\s*3\.\s*Energy/i },
      { label: '§4 Sector', pattern: /^#*\s*4\.\s*Sector/i },
      { label: '§5 Tax', pattern: /^#*\s*5\.\s*Tax/i },
      { label: '§6 Expansion', pattern: /^#*\s*6\.\s*(Country|Expansion)/i },
    ];
    for (const def of defs) {
      const idx = lines.findIndex((l) => def.pattern.test(l.trim()));
      if (idx >= 0) anchors.push({ label: def.label, line: idx + 1 });
    }
    return anchors;
  }, [lines]);

  const filteredDossiers = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    if (!q) return dossiers;
    return dossiers.filter(
      (d) => d.countryName.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q),
    );
  }, [dossiers, fileQuery]);

  if (!isOpen || !current) return null;

  const syncStatus = describeSyncStatus({
    lastServerSyncAt,
    lastCachedAt,
    syncOrigin,
    isOnline,
    isSyncing,
    syncError,
  });

  const lineFlags = new Map<number, VerifyFlag[]>();
  for (const f of flags) {
    if (f.source.file === current.fileName) {
      const existing = lineFlags.get(f.source.line) || [];
      existing.push(f);
      lineFlags.set(f.source.line, existing);
    }
  }

  const scrollToLine = (lineNum: number) => {
    setJumpLine(lineNum);
    lineRefs.current[lineNum]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Source markdown dossier viewer"
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-3xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCode2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Source Dossier Provenance Inspector ({current.fileName})
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Live markdown read directly from africa-regulatory/ or imported files
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close source dossier inspector"
            className={BTN_ICON}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* IndexedDB & Server Sync Status Bar */}
        <div
          aria-label="IndexedDB synchronization status"
          className={`px-4 sm:px-6 py-2.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
            syncStatus.state === 'error' || syncStatus.state === 'offline'
              ? 'bg-amber-50/70 text-amber-950'
              : 'bg-white text-slate-700'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {syncStatus.state === 'offline' ? (
              <WifiOff className="w-3.5 h-3.5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
            ) : syncStatus.state === 'error' ? (
              <AlertTriangle
                className="w-3.5 h-3.5 text-amber-800 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <Database
                className="w-3.5 h-3.5 text-emerald-800 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-slate-900">Sync Status:</span>
                <span
                  className={
                    syncStatus.state === 'synced'
                      ? 'font-medium text-emerald-900'
                      : syncStatus.state === 'offline' || syncStatus.state === 'error'
                        ? 'font-medium text-amber-900'
                        : 'font-medium text-slate-700'
                  }
                >
                  {syncStatus.headline}
                </span>
              </div>
              <p className="text-[11px] font-mono tabular-nums text-slate-500 truncate">
                {syncStatus.detail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onManualRefreshSync}
            disabled={isSyncing}
            className={`${BTN_SECONDARY} w-full sm:w-auto`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isSyncing ? 'Syncing...' : 'Manually Refresh Sync'}</span>
          </button>
        </div>

        {/* File search & active route quick-jump */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 bg-slate-50 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
                placeholder={`Filter ${dossiers.length} dossier files...`}
                aria-label="Filter source dossier files"
                className="w-full h-8 pl-8 pr-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-700"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {homeFile && (
                <button
                  type="button"
                  onClick={() => onSelectFile(homeFile)}
                  className={`h-8 px-2.5 text-xs font-mono rounded-md border cursor-pointer whitespace-nowrap ${
                    current.fileName === homeFile
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Home: {homeFile}
                </button>
              )}
              {targetFile && targetFile !== homeFile && (
                <button
                  type="button"
                  onClick={() => onSelectFile(targetFile)}
                  className={`h-8 px-2.5 text-xs font-mono rounded-md border cursor-pointer whitespace-nowrap ${
                    current.fileName === targetFile
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  Target: {targetFile}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {filteredDossiers.map((d) => {
              const active = d.fileName === current.fileName;
              return (
                <button
                  key={d.fileName}
                  type="button"
                  onClick={() => onSelectFile(d.fileName)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 border border-slate-300 font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  {d.fileName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section jump bar */}
        {sectionAnchors.length > 0 && (
          <div className="px-4 sm:px-6 py-2 border-b border-slate-200 bg-white flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-medium text-slate-500 mr-1 whitespace-nowrap">
              Jump to:
            </span>
            {sectionAnchors.map((sec) => (
              <button
                key={sec.label}
                type="button"
                onClick={() => scrollToLine(sec.line)}
                className={`px-2 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  jumpLine === sec.line
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {sec.label} (L{sec.line})
              </button>
            ))}
          </div>
        )}

        {/* Raw markdown lines */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-950 text-slate-200 font-mono text-xs leading-6">
          {lines.map((line, index) => {
            const lineNum = index + 1;
            const isHighlighted =
              (highlightedSource &&
                highlightedSource.file === current.fileName &&
                highlightedSource.line === lineNum) ||
              jumpLine === lineNum;
            const flagsOnLine = lineFlags.get(lineNum) || [];
            const hasCritical = flagsOnLine.some((f) => f.severity === 'critical');
            const hasWarning = flagsOnLine.some((f) => f.severity === 'warning');

            return (
              <div
                key={lineNum}
                ref={(el) => {
                  lineRefs.current[lineNum] = el;
                  if (
                    highlightedSource &&
                    highlightedSource.file === current.fileName &&
                    highlightedSource.line === lineNum
                  ) {
                    highlightedLineRef.current = el;
                  }
                }}
                className={`flex items-start gap-4 px-3 py-0.5 rounded ${
                  isHighlighted
                    ? 'bg-emerald-900/60 ring-1 ring-emerald-400'
                    : hasCritical
                      ? 'bg-red-950/60'
                      : hasWarning
                        ? 'bg-amber-950/50'
                        : ''
                }`}
              >
                <span className="w-8 text-right text-slate-500 select-none shrink-0 tabular-nums">
                  {lineNum}
                </span>
                <div className="flex-1 min-w-0">
                  <span className="whitespace-pre-wrap break-words">{line || ' '}</span>
                  {flagsOnLine.length > 0 && (
                    <div className="mt-1 mb-1.5 space-y-1">
                      {flagsOnLine.map((flag) => (
                        <p
                          key={flag.id}
                          className={`text-[11px] font-sans px-2 py-1 rounded ${
                            flag.severity === 'critical'
                              ? 'bg-red-900/80 text-red-100'
                              : flag.severity === 'warning'
                                ? 'bg-amber-900/80 text-amber-100'
                                : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          [{flag.severity.toUpperCase()}] {flag.title}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
