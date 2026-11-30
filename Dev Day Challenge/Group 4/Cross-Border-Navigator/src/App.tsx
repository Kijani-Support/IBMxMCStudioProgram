import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, MessageSquare, X } from 'lucide-react';
import { AdvisorChatDrawer } from './components/AdvisorChatDrawer';
import { AppHeader } from './components/AppHeader';
import { BriefOverviewStrip } from './components/BriefOverviewStrip';
import { BriefSections } from './components/BriefSections';
import { ComplianceCalendar } from './components/ComplianceCalendar';
import { DocumentsNeededView } from './components/DocumentsNeededView';
import { DossierDrawer } from './components/DossierDrawer';
import { ExpansionStrategyMap } from './components/ExpansionStrategyMap';
import { ImportDossierModal } from './components/ImportDossierModal';
import { MarketExplorerView } from './components/MarketExplorerView';
import { OfflineConnectivityGuard } from './components/OfflineConnectivityGuard';
import { useOnlineStatus } from './components/PWAControls';
import { PlaybookAndSecurityView } from './components/PlaybookAndSecurityView';
import { RegulatoryTimeline } from './components/RegulatoryTimeline';
import { RiskAssessmentView } from './components/RiskAssessmentView';
import { RouteControlBar } from './components/RouteControlBar';
import { VerifyFirstPanel } from './components/VerifyFirstPanel';
import { WorkspaceTabBar } from './components/WorkspaceTabBar';
import { useDossierStore } from './hooks/useDossierStore';
import {
  buildAiBriefContext,
  downloadMarkdownFile,
  getInitialUrlParams,
  readVerifiedFlagsFromStorage,
  WorkspaceTab,
} from './lib/briefHelpers';
import { buildRequiredDocuments } from './lib/founderPlaybook';
import { buildLaunchBrief } from './lib/launchBrief';
import { cacheLastLaunchBrief } from './lib/offlineCache';
import { generateLaunchBriefPdf } from './lib/pdfExporter';
import { SectorName, SourceRef } from './lib/types';

export default function App() {
  const initialParams = useMemo(() => getInitialUrlParams(), []);

  const [homeId, setHomeId] = useState<string>(initialParams.home);
  const [targetId, setTargetId] = useState<string>(initialParams.target);
  const [sector, setSector] = useState<SectorName>(initialParams.sector);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<WorkspaceTab>(initialParams.tab);

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiModel, setAiModel] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFile, setDrawerFile] = useState<string>('tanzania.md');
  const [highlightedSource, setHighlightedSource] = useState<SourceRef | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const isOnline = useOnlineStatus();
  const previousRouteKeyRef = useRef<string | null>(null);

  const {
    dossiers,
    loading,
    refreshing,
    loadError,
    usingOfflineCache,
    offlineCachedAt,
    lastServerSyncAt,
    syncOrigin,
    syncError,
    fetchDiskDossiers,
    handleImportFiles,
  } = useDossierStore({
    setHomeId,
    setTargetId,
    setSector,
    setAiSummary,
    setAiModel,
  });

  useEffect(() => {
    const routeKey = `${homeId}:${targetId}:${sector}`;
    if (previousRouteKeyRef.current !== null && previousRouteKeyRef.current !== routeKey) {
      setAiSummary(null);
      setAiModel(null);
      setAiError(null);
    }
    previousRouteKeyRef.current = routeKey;
  }, [homeId, targetId, sector]);

  useEffect(() => {
    if (typeof window === 'undefined' || dossiers.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    params.set('home', homeId);
    params.set('target', targetId);
    params.set('sector', sector);
    params.set('tab', activeWorkspaceTab);
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [homeId, targetId, sector, activeWorkspaceTab, dossiers.length]);

  const homeDossier = useMemo(
    () => dossiers.find((d) => d.id === homeId) || dossiers[0],
    [dossiers, homeId],
  );
  const targetDossier = useMemo(
    () => dossiers.find((d) => d.id === targetId) || dossiers[1] || dossiers[0],
    [dossiers, targetId],
  );

  const brief = useMemo(() => {
    if (!homeDossier || !targetDossier) return null;
    return buildLaunchBrief(homeDossier, targetDossier, sector);
  }, [homeDossier, targetDossier, sector]);

  useEffect(() => {
    if (!brief) return;
    void cacheLastLaunchBrief({
      homeId: brief.home.id,
      targetId: brief.target.id,
      sector: brief.sector,
      brief,
      aiSummary,
      aiModel,
    });
  }, [brief, aiSummary, aiModel]);

  const requiredDocsCount = useMemo(
    () => (brief ? buildRequiredDocuments(brief).length : 0),
    [brief],
  );

  const handleInspectSource = (source: SourceRef) => {
    setDrawerFile(source.file);
    setHighlightedSource(source);
    setDrawerOpen(true);
  };

  const handleGenerateAiSummary = async () => {
    if (!brief) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ briefContext: buildAiBriefContext(brief) }),
      });
      const payload = (await res.json()) as {
        summary?: string;
        model?: string;
        error?: string;
      };
      if (!res.ok || !payload.summary) {
        throw new Error(payload.error || `HTTP ${res.status}`);
      }
      setAiSummary(payload.summary);
      setAiModel(payload.model || 'gemini-4-hydrogen');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate summary');
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!brief) return;
    downloadMarkdownFile(
      brief,
      aiSummary,
      readVerifiedFlagsFromStorage(brief.home.id, brief.target.id),
    );
  };

  const handleDownloadHighFidelityPdf = () => {
    if (!brief) return;
    generateLaunchBriefPdf(brief, {
      allDossiers: dossiers,
      aiSummary,
      verifiedFlags: readVerifiedFlagsFromStorage(brief.home.id, brief.target.id),
      download: true,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col overflow-x-clip">
      <AppHeader
        brief={brief}
        dossiersCount={dossiers.length}
        activeWorkspaceTab={activeWorkspaceTab}
        onSelectTab={setActiveWorkspaceTab}
        onInspectTargetDossier={() => {
          if (targetDossier) setDrawerFile(targetDossier.fileName);
          setHighlightedSource(null);
          setDrawerOpen(true);
        }}
        onDownloadPdf={handleDownloadHighFidelityPdf}
        onDownloadMarkdown={handleDownloadMarkdown}
        onPrintView={() => window.print()}
      />

      <main
        id="top"
        className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-slate-500">
              Africa Regulatory Launch Brief · Parsed Directly from Country Markdown Dossiers
            </p>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {brief
                ? `${brief.home.countryName} to ${brief.target.countryName} — ${brief.sector} Launch Brief`
                : 'Cross-Border Regulatory & Tax Launch Brief'}
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              Side-by-side regulators, compliance steps, tax deltas, required documents, launch playbooks, security readiness, and automated dossier audits.
            </p>
          </div>

          {brief && (
            <div className="no-print flex items-center gap-2 text-xs text-slate-500 font-mono">
              <span>Sources:</span>
              {[brief.home.fileName, brief.target.fileName].map((fileName, idx) => (
                <span key={fileName} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerFile(fileName);
                      setHighlightedSource(null);
                      setDrawerOpen(true);
                    }}
                    className="underline decoration-slate-300 hover:text-emerald-800 cursor-pointer"
                  >
                    {fileName}
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <OfflineConnectivityGuard
          lastServerSyncAt={lastServerSyncAt}
          lastCachedAt={offlineCachedAt}
        />

        <RouteControlBar
          dossiers={dossiers}
          homeId={homeId}
          targetId={targetId}
          sector={sector}
          onHomeChange={setHomeId}
          onTargetChange={setTargetId}
          onSwapCountries={() => {
            setHomeId(targetId);
            setTargetId(homeId);
          }}
          onSectorChange={setSector}
          onOpenImport={() => setImportOpen(true)}
          onRefreshDisk={() => fetchDiskDossiers(true)}
          isRefreshing={refreshing}
        />

        {brief && (
          <WorkspaceTabBar
            activeTab={activeWorkspaceTab}
            verifyFlagsCount={brief.verifyFlags.length}
            marketsCount={Math.max(0, dossiers.length - 1)}
            requiredDocsCount={requiredDocsCount}
            onSelectTab={setActiveWorkspaceTab}
          />
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <div className="h-4 w-48 bg-slate-200 rounded mx-auto animate-pulse" />
            <div className="h-3 w-72 bg-slate-100 rounded mx-auto animate-pulse" />
            <p className="text-xs text-slate-500">Reading country dossiers from africa-regulatory/...</p>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="bg-white border border-red-200 rounded-xl p-6 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Unable to load dossier files</p>
              <p className="text-red-700">{loadError}</p>
            </div>
          </div>
        ) : brief ? (
          <>
            {usingOfflineCache && isOnline && (
              <div
                role="status"
                className="no-print bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-xs text-amber-950"
              >
                Serving cached dossier data and last generated brief from IndexedDB
                {offlineCachedAt ? ` (last synced ${new Date(offlineCachedAt).toLocaleString()})` : ''}.
              </div>
            )}

            {brief.home.id === brief.target.id && (
              <div
                role="status"
                className="no-print bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-xs text-amber-900"
              >
                Home and target country are currently set to <strong>{brief.home.countryName}</strong>. Choose a second country or load additional <code className="font-mono">.md</code> dossiers to compare cross-border differences.
              </div>
            )}

            {activeWorkspaceTab === 'brief' && (
              <div className="space-y-8">
                <BriefOverviewStrip
                  brief={brief}
                  aiSummary={aiSummary}
                  aiModel={aiModel}
                  aiLoading={aiLoading}
                  aiError={aiError}
                  isOnline={isOnline}
                  onGenerateAiSummary={handleGenerateAiSummary}
                  onInspectSource={handleInspectSource}
                />
                <BriefSections brief={brief} onInspectSource={handleInspectSource} />
                <RegulatoryTimeline brief={brief} onInspectSource={handleInspectSource} />
                <ComplianceCalendar brief={brief} onInspectSource={handleInspectSource} />
                <VerifyFirstPanel
                  homeId={brief.home.id}
                  targetId={brief.target.id}
                  flags={brief.verifyFlags}
                  activeSector={brief.sector}
                  onInspectSource={handleInspectSource}
                />
              </div>
            )}

            {activeWorkspaceTab === 'risk' && (
              <RiskAssessmentView brief={brief} onInspectSource={handleInspectSource} />
            )}

            {activeWorkspaceTab === 'map' && (
              <ExpansionStrategyMap
                brief={brief}
                dossiers={dossiers}
                onSelectHome={setHomeId}
                onSelectTarget={setTargetId}
                onInspectSource={handleInspectSource}
              />
            )}

            {activeWorkspaceTab === 'markets' && (
              <MarketExplorerView
                brief={brief}
                dossiers={dossiers}
                onSelectCorridor={(nextHome, nextTarget, nextSector) => {
                  setHomeId(nextHome);
                  setTargetId(nextTarget);
                  setSector(nextSector);
                  setActiveWorkspaceTab('brief');
                }}
                onSelectTarget={(nextTarget) => {
                  setTargetId(nextTarget);
                  setActiveWorkspaceTab('brief');
                }}
                onInspectSource={handleInspectSource}
              />
            )}

            {activeWorkspaceTab === 'documents' && (
              <DocumentsNeededView brief={brief} onInspectSource={handleInspectSource} />
            )}

            {(activeWorkspaceTab === 'checklist' || activeWorkspaceTab === 'security') && (
              <PlaybookAndSecurityView
                mode={activeWorkspaceTab}
                brief={brief}
                onInspectSource={handleInspectSource}
              />
            )}

            <section
              id="methodology"
              aria-labelledby="heading-methodology"
              className="no-print bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3"
            >
              <h2 id="heading-methodology" className="text-sm font-semibold text-slate-900">
                How This Navigator Reads Dossiers (Zero Hardcoding)
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every regulator name, compliance step, tax percentage, language, and regional bloc above is parsed live at runtime from the Markdown files in <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">africa-regulatory/*.md</code> (plus any <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.md</code> files you upload). The automated auditor cross-checks Section 1 blocs against Section 2 harmonisation claims, checks Section 4 sector rows for leaked Section 5 VAT/corporate-tax percentages or swapped regulators, and flags generic unlocalized agencies and verification tags with exact line numbers.
              </p>
            </section>
          </>
        ) : null}
      </main>

      <footer className="border-t border-slate-200 bg-white pt-5 pb-20 sm:pb-6 mt-10 sm:mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            Planning reference only — dossiers, playbooks, and launch briefs are not legal, tax, or financial advice. Verify each item with the named authority before commitment.
          </p>
          <p className="font-mono shrink-0">Source: africa-regulatory/*.md · playbooks/*.md</p>
        </div>
      </footer>

      <DossierDrawer
        isOpen={drawerOpen}
        dossiers={dossiers}
        activeFile={drawerFile}
        homeFile={homeDossier?.fileName}
        targetFile={targetDossier?.fileName}
        highlightedSource={highlightedSource}
        flags={brief?.verifyFlags || []}
        lastServerSyncAt={lastServerSyncAt}
        lastCachedAt={offlineCachedAt}
        syncOrigin={syncOrigin}
        isOnline={isOnline}
        isSyncing={refreshing}
        syncError={syncError}
        onManualRefreshSync={() => fetchDiskDossiers(true)}
        onSelectFile={(file) => {
          setDrawerFile(file);
          setHighlightedSource(null);
        }}
        onClose={() => setDrawerOpen(false)}
      />

      <ImportDossierModal
        isOpen={importOpen}
        dossiers={dossiers}
        homeId={homeId}
        targetId={targetId}
        onClose={() => setImportOpen(false)}
        onRefreshDisk={() => fetchDiskDossiers(true)}
        onSelectHome={setHomeId}
        onSelectTarget={setTargetId}
        onInspectFile={(fileName) => {
          setDrawerFile(fileName);
          setHighlightedSource(null);
          setDrawerOpen(true);
        }}
        onImportFiles={handleImportFiles}
      />

      <AdvisorChatDrawer
        isOpen={chatOpen}
        brief={brief}
        isOnline={isOnline}
        onClose={() => setChatOpen(false)}
      />

      <button
        type="button"
        onClick={() => setChatOpen((open) => !open)}
        aria-label={chatOpen ? 'Close AI Advisor' : 'Ask AI Advisor'}
        aria-haspopup="dialog"
        aria-expanded={chatOpen}
        className={`no-print fixed bottom-4 right-4 sm:bottom-5 sm:right-6 z-50 h-11 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white rounded-xl shadow-lg border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
          chatOpen
            ? 'bg-emerald-900 hover:bg-slate-900 border-emerald-700'
            : 'bg-slate-900 hover:bg-emerald-900 border-slate-700/80'
        }`}
      >
        {chatOpen ? (
          <X className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{chatOpen ? 'Close Advisor' : 'Ask AI Advisor'}</span>
      </button>
    </div>
  );
}
