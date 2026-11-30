import { exportBriefToMarkdown } from './launchBrief';
import { LaunchBrief, SECTORS, SectorName } from './types';

export interface RawDossierPayload {
  fileName: string;
  rawMarkdown: string;
}

export type WorkspaceTab =
  | 'brief'
  | 'risk'
  | 'map'
  | 'markets'
  | 'documents'
  | 'checklist'
  | 'security';

export function getInitialUrlParams(): {
  home: string;
  target: string;
  sector: SectorName;
  tab: WorkspaceTab;
} {
  if (typeof window === 'undefined') {
    return { home: 'tanzania', target: 'zambia', sector: 'Agritech', tab: 'brief' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawHome = params.get('home') || 'tanzania';
  const rawTarget = params.get('target') || 'zambia';
  const rawSector = params.get('sector') || 'Agritech';
  const rawTab = params.get('tab') || 'brief';

  const sector: SectorName = (SECTORS as readonly string[]).includes(rawSector)
    ? (rawSector as SectorName)
    : 'Agritech';
  const validTabs: WorkspaceTab[] = [
    'brief',
    'risk',
    'map',
    'markets',
    'documents',
    'checklist',
    'security',
  ];
  const tab: WorkspaceTab = validTabs.includes(rawTab as WorkspaceTab)
    ? (rawTab as WorkspaceTab)
    : 'brief';

  return { home: rawHome, target: rawTarget, sector, tab };
}

export function readVerifiedFlagsFromStorage(
  homeId: string,
  targetId: string,
): Record<string, { verified: boolean; note: string }> | undefined {
  try {
    const saved = localStorage.getItem(`cbn-verified:${homeId}:${targetId}`);
    if (saved) {
      return JSON.parse(saved) as Record<string, { verified: boolean; note: string }>;
    }
  } catch {
    // Ignore storage read errors
  }
  return undefined;
}

export function buildAiBriefContext(brief: LaunchBrief) {
  return {
    route: `${brief.home.countryName} (${brief.home.fileName}) -> ${brief.target.countryName} (${brief.target.fileName})`,
    sector: brief.sector,
    regulators: brief.regulators.map((r) => ({
      role: r.role,
      home: `${r.homeName} [${r.homeSource.file} ${r.homeSource.section}]`,
      target: `${r.targetName} [${r.targetSource.file} ${r.targetSource.section}]`,
    })),
    targetComplianceSteps: brief.compliance.targetSteps,
    complianceSource: `${brief.compliance.targetSource.file} ${brief.compliance.targetSource.section}`,
    taxes: {
      corporateTaxHome: `${brief.taxes.corporateTax.homeRaw} [${brief.taxes.corporateTax.homeSource.file} §5]`,
      corporateTaxTarget: `${brief.taxes.corporateTax.targetRaw} [${brief.taxes.corporateTax.targetSource.file} §5]`,
      vatHome: `${brief.taxes.vat.homeRaw} [${brief.taxes.vat.homeSource.file} §5]`,
      vatTarget: `${brief.taxes.vat.targetRaw} [${brief.taxes.vat.targetSource.file} §5]`,
    },
    languages: {
      homeOfficial: brief.languages.homeOfficial.value,
      targetOfficial: brief.languages.targetOfficial.value,
      shift: brief.languages.shiftSummary,
    },
    blocs: {
      home: brief.blocs.homeBlocs.value,
      target: brief.blocs.targetBlocs.value,
      shared: brief.blocs.sharedBlocs,
      corridor: brief.blocs.corridorSummary,
    },
    topVerifyFlags: brief.verifyFlags.slice(0, 5).map((f) => ({
      severity: f.severity,
      source: `${f.source.file} ${f.source.section} line ${f.source.line}`,
      title: f.title,
    })),
  };
}

export function downloadMarkdownFile(
  brief: LaunchBrief,
  aiSummary: string | null,
  verifiedFlags?: Record<string, { verified: boolean; note: string }>,
): void {
  const md = exportBriefToMarkdown(brief, aiSummary, verifiedFlags);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `launch-brief-${brief.home.id}-to-${brief.target.id}-${brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
