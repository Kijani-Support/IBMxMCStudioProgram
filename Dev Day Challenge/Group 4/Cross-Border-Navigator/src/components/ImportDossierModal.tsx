import { useState, ChangeEvent } from 'react';
import { X, Upload, FilePlus2, FolderOpen, Search, RefreshCw, Eye } from 'lucide-react';
import { CountryDossier } from '../lib/types';
import {
  BTN_COMPACT_OUTLINE,
  BTN_ICON,
  BTN_PRIMARY_EMERALD,
  BTN_SECONDARY,
  BTN_SOFT_EMERALD,
} from './uiButton';

interface ImportDossierModalProps {
  isOpen: boolean;
  dossiers: CountryDossier[];
  homeId: string;
  targetId: string;
  onClose: () => void;
  onRefreshDisk: () => Promise<void>;
  onSelectHome: (id: string) => void;
  onSelectTarget: (id: string) => void;
  onInspectFile: (fileName: string) => void;
  onImportFiles: (
    items: Array<{ fileName: string; rawMarkdown: string }>,
    saveToDisk: boolean,
  ) => Promise<void>;
}

export function ImportDossierModal({
  isOpen,
  dossiers,
  homeId,
  targetId,
  onClose,
  onRefreshDisk,
  onSelectHome,
  onSelectTarget,
  onInspectFile,
  onImportFiles,
}: ImportDossierModalProps) {
  const [activeTab, setActiveTab] = useState<'folder' | 'upload'>('folder');
  const [searchQuery, setSearchQuery] = useState('');
  const [fileName, setFileName] = useState('');
  const [markdownText, setMarkdownText] = useState('');
  const [saveToDisk, setSaveToDisk] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredDossiers = dossiers.filter((d) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.countryName.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      d.overview.regionalBlocs.value.some((b) => b.toLowerCase().includes(q))
    );
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await onRefreshDisk();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh africa-regulatory/');
    } finally {
      setRefreshing(false);
    }
  };

  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const mdFiles = files.filter((f) => f.name.toLowerCase().endsWith('.md'));
    if (mdFiles.length === 0) {
      setError('Please select one or more .md dossier files.');
      return;
    }

    setSubmitting(true);
    try {
      const loaded = await Promise.all(
        mdFiles.map(async (f) => ({
          fileName: f.name,
          rawMarkdown: await f.text(),
        })),
      );
      await onImportFiles(loaded, saveToDisk);
      setActiveTab('folder');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import files');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!markdownText.trim()) {
      setError('Paste a country dossier markdown document before importing.');
      return;
    }
    const cleanName = (fileName.trim() || 'custom-country.md').endsWith('.md')
      ? fileName.trim() || 'custom-country.md'
      : `${fileName.trim()}.md`;

    setSubmitting(true);
    try {
      await onImportFiles([{ fileName: cleanName, rawMarkdown: markdownText }], saveToDisk);
      setFileName('');
      setMarkdownText('');
      setActiveTab('folder');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse or save dossier');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manage country markdown dossiers"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Country Dossier Manager (.md)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Browse files loaded from africa-regulatory/ or upload additional .md dossiers from your PC
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier manager"
            className={BTN_ICON}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('folder')}
              className={`min-h-[34px] sm:min-h-[30px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                activeTab === 'folder'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>africa-regulatory/ ({dossiers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`min-h-[34px] sm:min-h-[30px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                activeTab === 'upload'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload from PC / Paste</span>
            </button>
          </div>

          {activeTab === 'folder' && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className={`${BTN_COMPACT_OUTLINE} w-full sm:w-auto`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh Folder</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        {activeTab === 'folder' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country, filename (e.g. egypt.md), or regional bloc (EAC, SADC, CEMAC)..."
                aria-label="Filter dossier files"
                className="w-full h-10 pl-9 pr-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {filteredDossiers.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No dossiers match &ldquo;{searchQuery}&rdquo;. Upload a new <code className="font-mono">.md</code> file from your PC.
                </div>
              ) : (
                filteredDossiers.map((d) => {
                  const isHome = d.id === homeId;
                  const isTarget = d.id === targetId;
                  return (
                    <div
                      key={d.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {d.countryName}
                          </span>
                          <span className="font-mono text-xs text-slate-500">{d.fileName}</span>
                          {isHome && (
                            <span className="text-xs font-semibold text-slate-700">· Active Home</span>
                          )}
                          {isTarget && (
                            <span className="text-xs font-semibold text-emerald-800">· Active Target</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 tabular-nums">
                          {d.overview.capital.value} · CIT {d.tax.corporateTaxRaw} · VAT {d.tax.vatRaw} ·{' '}
                          {d.overview.regionalBlocs.value.join(', ')} · {d.lineCount} lines
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectHome(d.id);
                            onClose();
                          }}
                          disabled={isHome}
                          className={`${BTN_COMPACT_OUTLINE} flex-1 sm:flex-initial`}
                        >
                          Set Home
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTarget(d.id);
                            onClose();
                          }}
                          disabled={isTarget}
                          className="h-9 sm:h-8 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex-1 sm:flex-initial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        >
                          Set Target
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onInspectFile(d.fileName);
                            onClose();
                          }}
                          aria-label={`Inspect ${d.fileName}`}
                          className={BTN_COMPACT_OUTLINE}
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={saveToDisk}
                onChange={(e) => setSaveToDisk(e.target.checked)}
                className="w-4 h-4 accent-emerald-800 rounded"
              />
              <span>
                Also save uploaded <code className="font-mono">.md</code> files into{' '}
                <code className="font-mono">africa-regulatory/</code> on disk
              </span>
            </label>

            <label
              htmlFor="dossier-file-upload"
              className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/70 transition-colors cursor-pointer text-center"
            >
              <Upload className="w-5 h-5 text-emerald-800" aria-hidden="true" />
              <span className="text-sm font-medium text-slate-800">
                {submitting ? 'Parsing & saving dossiers...' : 'Select .md dossier files from your PC'}
              </span>
              <span className="text-xs text-slate-500">
                Supports multi-select (e.g. kenya.md, rwanda.md, morocco.md)
              </span>
              <input
                id="dossier-file-upload"
                type="file"
                accept=".md,.markdown,.txt"
                multiple
                disabled={submitting}
                onChange={handleFileInput}
                className="sr-only"
              />
            </label>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-slate-200" />
              <span className="px-3 text-xs text-slate-400">or paste dossier markdown</span>
              <div className="flex-1 border-t border-slate-200" />
            </div>

            <form onSubmit={handlePasteSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="paste-filename"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Dossier filename
                </label>
                <input
                  id="paste-filename"
                  type="text"
                  placeholder="e.g. kenya.md"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="paste-markdown"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Markdown dossier content
                </label>
                <textarea
                  id="paste-markdown"
                  rows={6}
                  placeholder="Paste country dossier following the _template.md 6-section format..."
                  value={markdownText}
                  onChange={(e) => setMarkdownText(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`${BTN_SECONDARY} w-full sm:w-auto`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`${BTN_PRIMARY_EMERALD} w-full sm:w-auto`}
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Parse &amp; Add Dossier</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
