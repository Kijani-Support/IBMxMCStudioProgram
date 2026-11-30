import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileDown,
  FileText,
  Link2,
  Menu,
  Printer,
  X,
} from 'lucide-react';
import { WorkspaceTab } from '../lib/briefHelpers';
import { LaunchBrief } from '../lib/types';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAControls';
import { BTN_PRIMARY_DARK } from './uiButton';

interface AppHeaderProps {
  brief: LaunchBrief | null;
  dossiersCount: number;
  activeWorkspaceTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onInspectTargetDossier: () => void;
  onDownloadPdf: () => void;
  onDownloadMarkdown: () => void;
  onPrintView: () => void;
}

const MOBILE_TABS: ReadonlyArray<[WorkspaceTab, string]> = [
  ['brief', 'Launch Brief'],
  ['risk', 'Risk Assessment'],
  ['map', 'Strategy Map'],
  ['markets', 'Compare Markets'],
  ['documents', 'Documents Needed'],
  ['checklist', 'Checklist & Playbook'],
  ['security', 'Security Audit'],
];

export function AppHeader({
  brief,
  dossiersCount,
  activeWorkspaceTab,
  onSelectTab,
  onInspectTargetDossier,
  onDownloadPdf,
  onDownloadMarkdown,
  onPrintView,
}: AppHeaderProps) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 lg:flex-initial">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
          >
            {mobileNavOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
          <a
            href="#top"
            className="inline-flex items-center gap-2 text-sm sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap lg:shrink-0 font-display min-w-0"
          >
            <BrandMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <span className="truncate">Cross-Border Navigator</span>
          </a>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-slate-600"
        >
          {(
            [
              ['brief', 'Launch Brief'],
              ['risk', 'Risk Matrix'],
              ['map', 'Strategy Map'],
              ['markets', 'Markets'],
              ['documents', 'Documents'],
            ] as const
          ).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => onSelectTab(tabKey)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onInspectTargetDossier}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Source Dossiers
          </button>
        </nav>

        <div className="relative shrink-0" ref={exportMenuRef}>
          <button
            type="button"
            onClick={() => setExportMenuOpen((open) => !open)}
            disabled={!brief}
            aria-expanded={exportMenuOpen}
            className={BTN_PRIMARY_DARK}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Brief</span>
          </button>

          {exportMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDownloadPdf();
                  setExportMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-900 hover:bg-emerald-50 flex items-center gap-2.5 cursor-pointer"
              >
                <FileDown className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>Download High-Fidelity PDF (.pdf)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDownloadMarkdown();
                  setExportMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>Download Markdown (.md)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportMenuOpen(false);
                  onPrintView();
                }}
                className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>Print View</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleCopyShareLink}
                className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer border-t border-slate-100 mt-1 pt-2.5"
              >
                {linkCopied ? (
                  <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                )}
                <span>{linkCopied ? 'Corridor Link Copied' : 'Copy Shareable Corridor Link'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileNavOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-medium text-slate-700"
        >
          {MOBILE_TABS.map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => {
                onSelectTab(tabKey);
                setMobileNavOpen(false);
              }}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-left border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                activeWorkspaceTab === tabKey
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onInspectTargetDossier();
              setMobileNavOpen(false);
            }}
            className="col-span-2 sm:col-span-3 min-h-[40px] px-3 py-2 rounded-lg text-left border border-emerald-200 bg-emerald-50 text-emerald-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            Inspect Source Markdown Dossiers ({dossiersCount})
          </button>
          <div className="col-span-2 sm:col-span-3 empty:hidden">
            <PWAInstallButton className="w-full justify-center" />
          </div>
        </nav>
      )}
    </header>
  );
}
