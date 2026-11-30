import { escapeCsvCell } from './integrity';
import { cleanAuthorityName } from './launchBrief';
import { LaunchBrief, SourceRef } from './types';

export type StakeholderStatus =
  | 'not-contacted'
  | 'pending-response'
  | 'meeting-scheduled'
  | 'cleared';

export interface StakeholderContact {
  id: string;
  agencyName: string;
  jurisdiction: 'Target' | 'Home' | 'Corridor';
  roleMandate: string;
  contactName: string;
  contactDetails: string;
  status: StakeholderStatus;
  notes: string;
  isDefault: boolean;
  source?: SourceRef;
  updatedAt: string;
}

export const STAKEHOLDER_STATUS_LABELS: Record<StakeholderStatus, string> = {
  'not-contacted': 'Not Contacted',
  'pending-response': 'Pending Response',
  'meeting-scheduled': 'Meeting Scheduled',
  cleared: 'Cleared / Approved',
};

export function getStakeholderStorageKey(brief: LaunchBrief): string {
  return `cbn-stakeholders:${brief.home.id}:${brief.target.id}:${brief.sector}`;
}

export function buildDefaultStakeholders(brief: LaunchBrief): StakeholderContact[] {
  const { home, target, sector, taxes, compliance, blocs } = brief;
  const now = new Date().toISOString();
  const nonAuShared = blocs.sharedBlocs.filter((b) => !/african union/i.test(b));

  const defaults: StakeholderContact[] = [
    {
      id: `stk-target-ipa-${target.id}`,
      agencyName: taxes.investmentAgency.target.value,
      jurisdiction: 'Target',
      roleMandate: `Foreign entity registration, investor certificate & ${taxes.incentives.target.value}`,
      contactName: '',
      contactDetails: '',
      status: 'not-contacted',
      notes: '',
      isDefault: true,
      source: taxes.investmentAgency.target.source,
      updatedAt: now,
    },
    {
      id: `stk-target-cb-${target.id}`,
      agencyName: target.centralBank.name,
      jurisdiction: 'Target',
      roleMandate:
        sector === 'Fintech'
          ? `Payment/lending licensing, AML/CFT oversight & FX rules (${target.overview.currency.value})`
          : `FX settlement, cross-border capital inflows & dividend repatriation (${target.overview.currency.value})`,
      contactName: '',
      contactDetails: '',
      status: 'not-contacted',
      notes: '',
      isDefault: true,
      source: target.centralBank.source,
      updatedAt: now,
    },
    {
      id: `stk-target-dp-${target.id}`,
      agencyName: cleanAuthorityName(target.dataProtection.name),
      jurisdiction: 'Target',
      roleMandate: 'Data controller registration & cross-border customer PII transfer clearance',
      contactName: '',
      contactDetails: '',
      status: 'not-contacted',
      notes: /verify/i.test(target.dataProtection.rawText)
        ? `Dossier flags "${target.dataProtection.name}" — verify active registration desk & fees.`
        : '',
      isDefault: true,
      source: target.dataProtection.source,
      updatedAt: now,
    },
    {
      id: `stk-target-sector-${target.id}-${sector}`,
      agencyName:
        sector === 'Energy & manufacturing'
          ? target.energySector.regulator
          : compliance.targetRegulator,
      jurisdiction: 'Target',
      roleMandate: `${sector} statutory licensing & primary §4 compliance approvals`,
      contactName: '',
      contactDetails: '',
      status: 'not-contacted',
      notes: compliance.targetSteps[0] ? `Primary focus: ${compliance.targetSteps[0]}` : '',
      isDefault: true,
      source: compliance.targetSource,
      updatedAt: now,
    },
    {
      id: `stk-target-tax-${target.id}`,
      agencyName: `${target.countryName} Revenue Authority (Tax & VAT)`,
      jurisdiction: 'Target',
      roleMandate: `CIT (${taxes.corporateTax.targetRaw}), VAT (${taxes.vat.targetRaw}) & bilateral WHT treaty ruling`,
      contactName: '',
      contactDetails: '',
      status: 'not-contacted',
      notes: taxes.considerations.target.value,
      isDefault: true,
      source: taxes.vat.targetSource,
      updatedAt: now,
    },
    {
      id: `stk-home-corridor-${home.id}-${target.id}`,
      agencyName:
        nonAuShared.length > 0
          ? `${taxes.investmentAgency.home.value} / ${nonAuShared.join(' & ')} Desk`
          : taxes.investmentAgency.home.value,
      jurisdiction: nonAuShared.length > 0 ? 'Corridor' : 'Home',
      roleMandate:
        nonAuShared.length > 0
          ? `Home-side export clearance & ${nonAuShared.join('/')} Certificates of Origin`
          : `Home-country outbound capital & export compliance (${home.countryName})`,
      contactName: '',
      contactDetails: '',
      status: 'not-contacted',
      notes: '',
      isDefault: true,
      source: taxes.investmentAgency.home.source,
      updatedAt: now,
    },
  ];

  // Deduplicate by agencyName in case two roles point to the same authority (e.g., Central Bank for Fintech)
  const seen = new Set<string>();
  return defaults.filter((item) => {
    const norm = item.agencyName.trim().toLowerCase();
    if (seen.has(norm)) return false;
    seen.add(norm);
    return true;
  });
}

export function mergeStakeholdersWithDefaults(
  defaults: StakeholderContact[],
  saved: StakeholderContact[] | null,
): StakeholderContact[] {
  if (!saved || saved.length === 0) return defaults;
  const savedById = new Map(saved.map((item) => [item.id, item]));
  const mergedDefaults = defaults.map((def) => {
    const existing = savedById.get(def.id);
    if (!existing) return def;
    return {
      ...def,
      contactName: existing.contactName ?? def.contactName,
      contactDetails: existing.contactDetails ?? def.contactDetails,
      status: existing.status ?? def.status,
      notes: existing.notes ?? def.notes,
      updatedAt: existing.updatedAt ?? def.updatedAt,
    };
  });
  const defaultIds = new Set(defaults.map((d) => d.id));
  const customOnly = saved.filter((s) => !defaultIds.has(s.id));
  return [...mergedDefaults, ...customOnly];
}

export function createCustomStakeholder(input: {
  agencyName: string;
  jurisdiction: StakeholderContact['jurisdiction'];
  roleMandate: string;
  contactName: string;
  contactDetails: string;
  status: StakeholderStatus;
  notes: string;
}): StakeholderContact {
  const slug = input.agencyName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 32);
  return {
    id: `stk-custom-${slug || 'contact'}-${Date.now()}`,
    agencyName: input.agencyName.trim(),
    jurisdiction: input.jurisdiction,
    roleMandate: input.roleMandate.trim() || 'Corridor Regulatory / Advisory Contact',
    contactName: input.contactName.trim(),
    contactDetails: input.contactDetails.trim(),
    status: input.status,
    notes: input.notes.trim(),
    isDefault: false,
    updatedAt: new Date().toISOString(),
  };
}

export function exportStakeholdersToCsv(
  brief: LaunchBrief,
  contacts: StakeholderContact[],
): string {
  const header = [
    'Corridor',
    'Sector',
    'Jurisdiction',
    'Agency / Regulator',
    'Role / Mandate',
    'Engagement Status',
    'Contact Person / Desk',
    'Email / Phone / Portal',
    'Engagement Notes',
    'Source Citation',
    'Last Updated',
  ];
  const corridorLabel = `${brief.home.countryName} -> ${brief.target.countryName}`;
  const rows = contacts.map((c) => [
    corridorLabel,
    brief.sector,
    c.jurisdiction,
    c.agencyName,
    c.roleMandate,
    STAKEHOLDER_STATUS_LABELS[c.status],
    c.contactName,
    c.contactDetails,
    c.notes,
    c.source ? `${c.source.file} ${c.source.section} L${c.source.line}` : 'Custom entry',
    c.updatedAt,
  ]);
  return [header, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\r\n');
}

