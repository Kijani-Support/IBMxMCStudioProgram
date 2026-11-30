import { cleanAuthorityName } from './dossierAuditor';
import { buildRegulatoryTimeline } from './regulatoryTimeline';
import { RiskCategory } from './riskMatrix';
import { LaunchBrief, SourceRef } from './types';

export type ComplianceGapDifficulty = 'High' | 'Moderate' | 'Low';
export type ComplianceGapDurationBucket = 'fast' | 'medium' | 'extended';

export interface ComplianceGapItem {
  id: string;
  title: string;
  category: RiskCategory;
  authority: string;
  difficulty: ComplianceGapDifficulty;
  durationBucket: ComplianceGapDurationBucket;
  durationWeeks: number;
  startWeek: number;
  endWeek: number;
  timelineRiskScore: number;
  priorityRank: number;
  bottleneckLevel: 'Critical Bottleneck' | 'Elevated Delay' | 'Moderate Friction' | 'Low Friction';
  gapReason: string;
  priorityAction: string;
  source: SourceRef;
}

export interface ComplianceGapHeatmapResult {
  items: ComplianceGapItem[];
  matrixCounts: Record<ComplianceGapDifficulty, Record<ComplianceGapDurationBucket, number>>;
  topBottlenecks: ComplianceGapItem[];
  averageTimelineRisk: number;
  criticalBottleneckCount: number;
}

function getDurationBucket(durationWeeks: number): ComplianceGapDurationBucket {
  if (durationWeeks <= 2) return 'fast';
  if (durationWeeks <= 4) return 'medium';
  return 'extended';
}

function getBottleneckLevel(
  difficulty: ComplianceGapDifficulty,
  bucket: ComplianceGapDurationBucket,
): ComplianceGapItem['bottleneckLevel'] {
  if (
    (difficulty === 'High' && (bucket === 'extended' || bucket === 'medium')) ||
    (difficulty === 'Moderate' && bucket === 'extended')
  ) {
    return 'Critical Bottleneck';
  }
  if (
    (difficulty === 'High' && bucket === 'fast') ||
    (difficulty === 'Moderate' && bucket === 'medium') ||
    (difficulty === 'Low' && bucket === 'extended')
  ) {
    return 'Elevated Delay';
  }
  if (difficulty === 'Moderate' || bucket === 'medium') {
    return 'Moderate Friction';
  }
  return 'Low Friction';
}

export function buildComplianceGapHeatmap(brief: LaunchBrief): ComplianceGapHeatmapResult {
  const timeline = buildRegulatoryTimeline(brief);
  const { home, target, sector, taxes, languages, blocs, verifyFlags } = brief;

  const criticalCount = verifyFlags.filter((f) => f.severity === 'critical').length;
  const unnamedSectorFlag = verifyFlags.find(
    (f) => f.category === 'incomplete-agency' && f.sectorScope === sector,
  );
  const dpVerifyFlag = verifyFlags.some(
    (f) =>
      f.category === 'verify-marker' &&
      f.fileName === target.fileName &&
      /data protection/i.test(f.title),
  );
  const sameCentralBank = home.centralBank.name === target.centralBank.name;
  const nonAuShared = blocs.sharedBlocs.filter((b) => !/african union/i.test(b));
  const nonAuHomeOnly = blocs.homeOnlyBlocs.filter((b) => !/african union/i.test(b));
  const nonAuTargetOnly = blocs.targetOnlyBlocs.filter((b) => !/african union/i.test(b));

  const rawItems: Omit<ComplianceGapItem, 'priorityRank'>[] = timeline.milestones.map((m) => {
    let category: RiskCategory = 'Regulatory';
    let difficulty: ComplianceGapDifficulty = 'Moderate';
    let gapReason = m.notes;
    let priorityAction = `Prepare ${m.authority} dossier package ahead of Week ${m.startWeek}.`;
    let extraWeight = m.parallelizable ? 0 : 8;

    if (m.id === 'tl-entity-ipa') {
      category = 'Regulatory';
      difficulty = criticalCount > 0 ? 'High' : 'Moderate';
      if (criticalCount > 0) extraWeight += 6;
      priorityAction =
        criticalCount > 0
          ? `Resolve ${criticalCount} critical Verify-First contradiction(s) before filing incorporation with ${taxes.investmentAgency.target.value}.`
          : `Submit incorporation and investor certificate package to ${taxes.investmentAgency.target.value}.`;
    } else if (m.id === 'tl-language') {
      category = 'Operational';
      const completeShift = languages.differs && languages.sharedOfficial.length === 0;
      difficulty = completeShift ? 'High' : languages.differs ? 'Moderate' : 'Low';
      gapReason = completeShift
        ? `No shared official language (${languages.shiftSummary}); statutory filings and contracts require certified translation.`
        : languages.operationalImpact;
      priorityAction = completeShift
        ? `Engage sworn legal translators in ${target.countryName} during Week 1 to avoid downstream licensing rejection.`
        : languages.differs
          ? `Adapt customer-facing & field operational docs (${languages.shiftSummary}) while reusing shared official contracts.`
          : `Reuse existing ${languages.sharedOfficial.join('/')} agreements with minimal local counsel adaptation.`;
    } else if (m.id === 'tl-tax-vat') {
      category = 'Tax';
      const citDeltaAbs = Math.abs(taxes.corporateTax.deltaPp ?? 0);
      const vatDeltaAbs = Math.abs(taxes.vat.deltaPp ?? 0);
      difficulty =
        citDeltaAbs >= 5 || vatDeltaAbs >= 4 || Boolean(taxes.corporateTax.targetNote)
          ? 'High'
          : 'Moderate';
      gapReason = `CIT ${taxes.corporateTax.deltaSummary}; VAT ${taxes.vat.deltaSummary}. WHT (5–15%) & e-invoicing rules require confirmation.`;
      priorityAction = `Confirm bilateral DTA withholding tax rates and configure ERP VAT (${taxes.vat.targetRaw}) compliance.`;
    } else if (m.id === 'tl-central-bank') {
      category = sector === 'Fintech' ? 'Regulatory' : 'Tax';
      if (sector === 'Fintech') {
        difficulty = 'High';
        extraWeight += 10;
        gapReason = `${target.centralBank.name} payment/lending licensing requires full AML/CFT controls, local governance, and capital thresholds.`;
        priorityAction = `Initiate pre-application engagement with ${target.centralBank.name} immediately alongside entity setup.`;
      } else {
        difficulty = sameCentralBank ? 'Low' : 'Moderate';
        priorityAction = sameCentralBank
          ? `Verify shared ${target.centralBank.name} settlement reporting with your commercial bank.`
          : `Open onshore multi-currency accounts and document capital repatriation approvals with ${target.centralBank.name}.`;
      }
    } else if (m.id === 'tl-data-protection') {
      category = 'Regulatory';
      const sensitive = sector === 'Fintech' || sector === 'Healthtech' || sector === 'Edtech';
      difficulty = dpVerifyFlag || sensitive ? 'High' : 'Moderate';
      if (dpVerifyFlag) extraWeight += 6;
      priorityAction = dpVerifyFlag
        ? `Verify operational registrar status and cross-border PII transfer rules with ${cleanAuthorityName(target.dataProtection.name)} before launch.`
        : `Submit data controller registration and PII cross-border transfer safeguards to ${cleanAuthorityName(target.dataProtection.name)}.`;
    } else if (m.id === 'tl-border-customs') {
      category = 'Operational';
      const noSubBloc = nonAuShared.length === 0;
      const splitBloc =
        nonAuHomeOnly.length > 0 && nonAuTargetOnly.length > 0 && nonAuShared.length > 0;
      difficulty = noSubBloc ? 'High' : splitBloc ? 'Moderate' : 'Low';
      priorityAction = noSubBloc
        ? `Establish onshore customs broker relationships and third-country import tariffs for ${target.countryName}.`
        : `Prepare ${nonAuShared.join('/')} Certificates of Origin and SPS clearances prior to first shipment.`;
    } else {
      category = 'Regulatory';
      const genericAgencyInStep = /ministry|authority|bureau|board|revenue/i.test(m.title);
      const heavyLicenseStep = /eia|environmental|licensing|medicines|pharmacy|board|accreditation/i.test(
        m.title,
      );
      if ((unnamedSectorFlag && genericAgencyInStep) || heavyLicenseStep) {
        difficulty = 'High';
        if (unnamedSectorFlag) extraWeight += 8;
      } else if (m.durationWeeks >= 4) {
        difficulty = 'Moderate';
      } else {
        difficulty = 'Low';
      }
      priorityAction = genericAgencyInStep
        ? `Verify exact statutory authority name, permit class, and official fee schedule in ${target.countryName} before filing.`
        : `Assign an internal compliance owner to submit ${m.title} documentation by Week ${m.startWeek}.`;
    }

    const durationBucket = getDurationBucket(m.durationWeeks);
    const diffWeight = difficulty === 'High' ? 3 : difficulty === 'Moderate' ? 2 : 1;
    const durWeight = durationBucket === 'extended' ? 3 : durationBucket === 'medium' ? 2 : 1;
    const baseScore = diffWeight * 16 + durWeight * 12 + extraWeight;
    const timelineRiskScore = Math.max(14, Math.min(98, baseScore));

    return {
      id: `gap-${m.id}`,
      title: m.title,
      category,
      authority: m.authority,
      difficulty,
      durationBucket,
      durationWeeks: m.durationWeeks,
      startWeek: m.startWeek,
      endWeek: m.endWeek,
      timelineRiskScore,
      bottleneckLevel: getBottleneckLevel(difficulty, durationBucket),
      gapReason,
      priorityAction,
      source: m.source,
    };
  });

  const sorted = [...rawItems].sort(
    (a, b) =>
      b.timelineRiskScore - a.timelineRiskScore ||
      b.durationWeeks - a.durationWeeks ||
      a.title.localeCompare(b.title),
  );

  const items: ComplianceGapItem[] = sorted.map((item, idx) => ({
    ...item,
    priorityRank: idx + 1,
  }));

  const matrixCounts: Record<ComplianceGapDifficulty, Record<ComplianceGapDurationBucket, number>> = {
    High: { fast: 0, medium: 0, extended: 0 },
    Moderate: { fast: 0, medium: 0, extended: 0 },
    Low: { fast: 0, medium: 0, extended: 0 },
  };

  let sumScore = 0;
  let criticalBottleneckCount = 0;
  for (const item of items) {
    matrixCounts[item.difficulty][item.durationBucket] += 1;
    sumScore += item.timelineRiskScore;
    if (item.bottleneckLevel === 'Critical Bottleneck') {
      criticalBottleneckCount += 1;
    }
  }

  return {
    items,
    matrixCounts,
    topBottlenecks: items.slice(0, 3),
    averageTimelineRisk: items.length > 0 ? Math.round(sumScore / items.length) : 0,
    criticalBottleneckCount,
  };
}
