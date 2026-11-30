import { cleanAuthorityName } from './dossierAuditor';
import { LaunchBrief, SourceRef } from './types';

export interface TimelineMilestone {
  id: string;
  title: string;
  category: 'Entity & Legal' | 'Central Bank & Tax' | 'Data Protection' | 'Sector & Border';
  authority: string;
  startWeek: number;
  durationWeeks: number;
  endWeek: number;
  dependency: string;
  parallelizable: boolean;
  notes: string;
  source: SourceRef;
}

export interface RegulatoryTimelineResult {
  totalWeeks: number;
  criticalPathLabel: string;
  milestones: TimelineMilestone[];
}

export function buildRegulatoryTimeline(brief: LaunchBrief): RegulatoryTimelineResult {
  const { home, target, sector, taxes, languages, blocs, compliance, verifyFlags } = brief;
  const milestones: TimelineMilestone[] = [];
  const criticalCount = verifyFlags.filter((f) => f.severity === 'critical').length;
  const dpName = cleanAuthorityName(target.dataProtection.name);
  const nonAuShared = blocs.sharedBlocs.filter((b) => !/african union/i.test(b));

  const entityDuration = criticalCount > 0 ? 3 : 2;
  milestones.push({
    id: 'tl-entity-ipa',
    title: 'Verify-First Audit & Subsidiary/Branch Registration',
    category: 'Entity & Legal',
    authority: taxes.investmentAgency.target.value,
    startWeek: 1,
    durationWeeks: entityDuration,
    endWeek: 1 + entityDuration - 1,
    dependency: 'Initial filing prerequisite',
    parallelizable: false,
    notes:
      criticalCount > 0
        ? `Includes 1-week buffer to resolve ${criticalCount} critical dossier flag(s) before filing with ${taxes.investmentAgency.target.value}.`
        : `File incorporation & investment incentive application with ${taxes.investmentAgency.target.value}.`,
    source: taxes.investmentAgency.target.source,
  });

  const langDuration = !languages.differs ? 1 : languages.sharedOfficial.length === 0 ? 4 : 2;
  milestones.push({
    id: 'tl-language',
    title: !languages.differs
      ? `Reuse ${languages.sharedOfficial.join('/')} Legal Templates`
      : languages.sharedOfficial.length === 0
        ? `Sworn Legal Translation (${languages.targetOfficial.value.join(', ')})`
        : `Localize Consumer/Field Contracts (${languages.shiftSummary})`,
    category: 'Entity & Legal',
    authority: `Legal Counsel (${target.countryName})`,
    startWeek: 1,
    durationWeeks: langDuration,
    endWeek: langDuration,
    dependency: 'Runs parallel with entity formation',
    parallelizable: true,
    notes: languages.operationalImpact,
    source: languages.targetOfficial.source,
  });

  const taxStart = 2;
  const taxDuration = 3;
  milestones.push({
    id: 'tl-tax-vat',
    title: `CIT (${taxes.corporateTax.targetRaw}) & VAT (${taxes.vat.targetRaw}) Tax ID Setup`,
    category: 'Central Bank & Tax',
    authority: `${target.countryName} Revenue Authority`,
    startWeek: taxStart,
    durationWeeks: taxDuration,
    endWeek: taxStart + taxDuration - 1,
    dependency: 'After local entity name reservation',
    parallelizable: true,
    notes: `Confirm withholding tax rates (5–15% baseline) & e-invoicing readiness (${taxes.vat.deltaSummary}).`,
    source: taxes.vat.targetSource,
  });

  const sameCentralBank = home.centralBank.name === target.centralBank.name;
  const cbStart = 2;
  const cbDuration = sector === 'Fintech' ? 8 : sameCentralBank ? 2 : 4;
  milestones.push({
    id: 'tl-central-bank',
    title:
      sector === 'Fintech'
        ? `Central Bank Payment / Lending Licensing (${target.centralBank.name})`
        : 'FX Settlement & Capital Repatriation Clearance',
    category: 'Central Bank & Tax',
    authority: target.centralBank.name,
    startWeek: cbStart,
    durationWeeks: cbDuration,
    endWeek: cbStart + cbDuration - 1,
    dependency:
      sector === 'Fintech'
        ? 'Requires AML/CFT manual & local entity incorporation'
        : 'Runs parallel with corporate bank account onboarding',
    parallelizable: sector !== 'Fintech',
    notes: sameCentralBank
      ? `Shared regional central bank (${target.centralBank.name}) reduces FX friction; verify cross-border passporting.`
      : `Separate central bank jurisdiction (${target.overview.currency.value}); confirm foreign capital & dividend repatriation rules.`,
    source: target.centralBank.source,
  });

  const dpNeedsVerify = /verify/i.test(target.dataProtection.rawText);
  const dpSensitiveSector = sector === 'Healthtech' || sector === 'Edtech' || sector === 'Fintech';
  const dpStart = 3;
  const dpDuration = dpNeedsVerify || dpSensitiveSector ? 4 : 3;
  milestones.push({
    id: 'tl-data-protection',
    title: `Data Controller Registration (${dpName})`,
    category: 'Data Protection',
    authority: dpName,
    startWeek: dpStart,
    durationWeeks: dpDuration,
    endWeek: dpStart + dpDuration - 1,
    dependency: 'After PII & cross-border data flow mapping',
    parallelizable: true,
    notes: dpNeedsVerify
      ? `Dossier flags "${target.dataProtection.name}" — confirm operational registrar status & registration thresholds first.`
      : `Register data processing workflows and cross-border transfer safeguards with ${dpName}.`,
    source: target.dataProtection.source,
  });

  compliance.targetSteps.forEach((step, idx) => {
    const lower = step.toLowerCase();
    let duration = 4;
    let start = 3 + (idx % 2);
    if (/eia|environmental|licensing|medicines|pharmacy|board|accreditation/i.test(lower)) {
      duration = 5;
      start = 4;
    } else if (/phytosanitary|standards|customs|export|cross-border/i.test(lower)) {
      duration = 4;
      start = 4 + (idx > 1 ? 1 : 0);
    } else if (/land|lease|aml|consumer|content|ip/i.test(lower)) {
      duration = 3;
      start = 3;
    }

    const cleanStep = step.charAt(0).toUpperCase() + step.slice(1);
    milestones.push({
      id: `tl-sector-${idx}`,
      title: `${sector} Step ${idx + 1}: ${cleanStep}`,
      category: 'Sector & Border',
      authority:
        sector === 'Energy & manufacturing' && idx === 0
          ? target.energySector.regulator
          : sector === 'Fintech' && idx === 0
            ? target.centralBank.name
            : `${target.countryName} Sector Authority (§4)`,
      startWeek: start,
      durationWeeks: duration,
      endWeek: start + duration - 1,
      dependency: 'Requires corporate registration & statutory fee schedule check',
      parallelizable: idx > 0,
      notes: /ministry|authority|bureau|board|revenue/i.test(lower)
        ? `Confirm exact statutory agency name & permit fees (template uses generic phrasing in ${target.fileName} §4).`
        : `Parsed directly from ${target.fileName} §4 compliance row.`,
      source: compliance.targetSource,
    });
  });

  milestones.push({
    id: 'tl-border-customs',
    title:
      nonAuShared.length > 0
        ? `${nonAuShared.join('/')} Certificate of Origin & Border Clearance`
        : 'Third-Country Customs & Import Permit Setup',
    category: 'Sector & Border',
    authority: `${home.countryName} & ${target.countryName} Customs`,
    startWeek: 5,
    durationWeeks: nonAuShared.length > 0 ? 3 : 4,
    endWeek: nonAuShared.length > 0 ? 7 : 8,
    dependency: 'Final operational readiness before first cross-border delivery',
    parallelizable: true,
    notes:
      nonAuShared.length > 0
        ? `File origin & SPS declarations under shared ${nonAuShared.join(', ')} rules.`
        : 'No shared sub-regional trade bloc; expect standard third-country customs duties & permits.',
    source: blocs.targetBlocs.source,
  });

  const totalWeeks = milestones.reduce((max, m) => Math.max(max, m.endWeek), 1);

  return {
    totalWeeks,
    criticalPathLabel: `Weeks 1–${totalWeeks} estimated end-to-end lead time (${milestones.filter((m) => m.parallelizable).length} parallel tracks)`,
    milestones,
  };
}
