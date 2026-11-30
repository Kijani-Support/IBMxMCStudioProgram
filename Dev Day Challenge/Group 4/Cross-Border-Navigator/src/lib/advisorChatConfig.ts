import { buildRequiredDocuments } from './founderPlaybook';
import { LaunchBrief } from './types';

export type ChatRoleKey = 'general' | 'fast' | 'interactive' | 'deep';

export interface ChatRoleOption {
  key: ChatRoleKey;
  label: string;
  model: string;
  description: string;
}

export const ROLE_OPTIONS: ChatRoleOption[] = [
  {
    key: 'general',
    label: 'Launch Advisor',
    model: 'gemini-4-hydrogen',
    description: 'General cross-border guidance & plain-English explanations',
  },
  {
    key: 'fast',
    label: 'Fast Lookup',
    model: 'gemini-3.1-flash-lite',
    description: 'Quick tax rates, document names & bloc answers',
  },
  {
    key: 'interactive',
    label: 'Playbook Architect',
    model: 'gemini-4-hydrogen (High Thinking)',
    description: 'Complex launch sequencing, checklists & data pipelines',
  },
  {
    key: 'deep',
    label: 'Deep Audit & Security',
    model: 'gemini-4-hydrogen (Deep XHigh)',
    description: 'Deep reasoning on Verify-First contradictions & security',
  },
];

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  roleLabel?: string;
}

export function buildAdvisorContextPayload(brief: LaunchBrief | null): Record<string, unknown> {
  if (!brief) return {};
  return {
    route: `${brief.home.countryName} (${brief.home.fileName}) -> ${brief.target.countryName} (${brief.target.fileName})`,
    sector: brief.sector,
    regulators: brief.regulators.map((r) => ({
      role: r.role,
      home: `${r.homeName} [${r.homeSource.file} ${r.homeSource.section} L${r.homeSource.line}]`,
      target: `${r.targetName} [${r.targetSource.file} ${r.targetSource.section} L${r.targetSource.line}]`,
    })),
    complianceStepsTarget: brief.compliance.targetSteps,
    taxes: {
      corporateTax: `${brief.taxes.corporateTax.homeRaw} -> ${brief.taxes.corporateTax.targetRaw} (${brief.taxes.corporateTax.deltaSummary})`,
      vat: `${brief.taxes.vat.homeRaw} -> ${brief.taxes.vat.targetRaw} (${brief.taxes.vat.deltaSummary})`,
    },
    languages: {
      home: brief.languages.homeOfficial.value,
      target: brief.languages.targetOfficial.value,
      impact: brief.languages.operationalImpact,
    },
    blocs: {
      home: brief.blocs.homeBlocs.value,
      target: brief.blocs.targetBlocs.value,
      shared: brief.blocs.sharedBlocs,
      corridor: brief.blocs.corridorSummary,
    },
    verifyFlags: brief.verifyFlags.slice(0, 8).map((f) => ({
      severity: f.severity,
      source: `${f.source.file} ${f.source.section} L${f.source.line}`,
      title: f.title,
      recommendation: f.recommendation,
    })),
    documentsNeeded: buildRequiredDocuments(brief).map((d) => ({
      category: d.category,
      title: d.title,
      authority: d.issuingAuthority,
      source: `${d.source.file} ${d.source.section} L${d.source.line}`,
    })),
  };
}

export function getAdvisorStarterPrompts(brief: LaunchBrief | null): string[] {
  if (!brief) return ['How do I compare two country dossiers?'];
  return [
    `What documents do I need first to launch ${brief.sector} from ${brief.home.countryName} into ${brief.target.countryName}?`,
    `Explain the top Verify-First dossier errors between ${brief.home.fileName} and ${brief.target.fileName}.`,
    `How do the ${brief.blocs.corridorSummary} bloc rules affect cross-border operations?`,
  ];
}
