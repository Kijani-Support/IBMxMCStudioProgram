import { auditSingleDossier, cleanAuthorityName } from './launchBrief';
import { CountryDossier, LaunchBrief, SectorName } from './types';

export interface BenchmarkCorridor {
  id: string;
  groupLabel: string;
  sector: SectorName;
  homeId: string;
  targetId: string;
  blocAngle: string;
}

export const BENCHMARK_CORRIDORS: BenchmarkCorridor[] = [
  {
    id: 'group-1',
    groupLabel: 'CEMAC Shared Bank',
    sector: 'Fintech',
    homeId: 'cameroon',
    targetId: 'gabon',
    blocAngle: 'Inside CEMAC (BEAC shared central bank)',
  },
  {
    id: 'group-2',
    groupLabel: 'EAC Language Shift',
    sector: 'Healthtech',
    homeId: 'kenya',
    targetId: 'rwanda',
    blocAngle: 'Inside EAC, French/Kinyarwanda shift',
  },
  {
    id: 'group-3',
    groupLabel: 'SADC Edtech',
    sector: 'Edtech',
    homeId: 'zambia',
    targetId: 'malawi',
    blocAngle: 'Inside SADC, minors’ data compliance',
  },
  {
    id: 'group-4',
    groupLabel: 'EAC → SADC Produce',
    sector: 'Agritech',
    homeId: 'tanzania',
    targetId: 'zambia',
    blocAngle: 'EAC to SADC via shared COMESA/SADC',
  },
  {
    id: 'group-5',
    groupLabel: 'WAEMU Shared CFA',
    sector: 'Retail & ecommerce',
    homeId: 'cote-divoire',
    targetId: 'senegal',
    blocAngle: 'Inside WAEMU (shared BCEAO & XOF)',
  },
  {
    id: 'group-6',
    groupLabel: 'No Shared Bloc',
    sector: 'Energy & manufacturing',
    homeId: 'morocco',
    targetId: 'benin',
    blocAngle: 'North Africa to WAEMU, no shared bloc',
  },
  {
    id: 'group-7',
    groupLabel: 'EAC Digital Tax',
    sector: 'Retail & ecommerce',
    homeId: 'kenya',
    targetId: 'tanzania',
    blocAngle: 'Inside EAC, digital-service tax & VAT delta',
  },
];

export interface MarketScreeningRow {
  dossier: CountryDossier;
  sharedSubBlocs: string[];
  languageMatch: 'identical' | 'partial' | 'shift';
  languageLabel: string;
  citRate: number | null;
  citDeltaPp: number | null;
  vatRate: number | null;
  vatDeltaPp: number | null;
  sectorRegulator: string;
  centralBank: string;
  dataProtection: string;
  criticalFlags: number;
  totalFlags: number;
  fitScore: number;
}

export function screenTargetMarkets(
  home: CountryDossier,
  allDossiers: CountryDossier[],
  sector: SectorName,
): MarketScreeningRow[] {
  const homeSubBlocs = home.overview.regionalBlocs.value
    .filter((b) => !/african union/i.test(b))
    .map((b) => b.trim().toUpperCase());
  const homeOffLangs = home.overview.officialLanguages.value.map((l) => l.toLowerCase());

  return allDossiers
    .filter((d) => d.id !== home.id)
    .map((d) => {
      const targetSubBlocs = d.overview.regionalBlocs.value.filter(
        (b) => !/african union/i.test(b),
      );
      const sharedSubBlocs = targetSubBlocs.filter((b) =>
        homeSubBlocs.includes(b.trim().toUpperCase()),
      );

      const targetOffLangs = d.overview.officialLanguages.value;
      const sharedLangs = targetOffLangs.filter((l) =>
        homeOffLangs.includes(l.toLowerCase()),
      );
      const exactLangMatch =
        sharedLangs.length === targetOffLangs.length &&
        targetOffLangs.length === homeOffLangs.length;
      const languageMatch: MarketScreeningRow['languageMatch'] = exactLangMatch
        ? 'identical'
        : sharedLangs.length > 0
          ? 'partial'
          : 'shift';

      const languageLabel =
        languageMatch === 'identical'
          ? `Shared (${targetOffLangs.join(', ')})`
          : languageMatch === 'partial'
            ? `Partial (${sharedLangs.join(', ')})`
            : `Shift → ${targetOffLangs.join(', ')}`;

      const citDeltaPp =
        home.tax.corporateTaxRate !== null && d.tax.corporateTaxRate !== null
          ? Number((d.tax.corporateTaxRate - home.tax.corporateTaxRate).toFixed(2))
          : null;
      const vatDeltaPp =
        home.tax.vatRate !== null && d.tax.vatRate !== null
          ? Number((d.tax.vatRate - home.tax.vatRate).toFixed(2))
          : null;

      const flags = auditSingleDossier(d, sector);
      const relevantFlags = flags.filter(
        (f) => f.sectorScope === 'All' || f.sectorScope === sector,
      );
      const criticalFlags = relevantFlags.filter((f) => f.severity === 'critical').length;

      let sectorRegulator = d.sectorCompliance[sector]?.firstLineRegulator || 'See §4';
      if (sector === 'Fintech') {
        sectorRegulator = d.centralBank.name;
      } else if (sector === 'Energy & manufacturing') {
        sectorRegulator = d.energySector.regulator;
      }

      // Transparent expansion readiness heuristic (0 - 100)
      let fitScore = 25;
      if (sharedSubBlocs.length > 0) fitScore += 30;
      if (languageMatch === 'identical') fitScore += 20;
      else if (languageMatch === 'partial') fitScore += 12;
      if (citDeltaPp !== null && citDeltaPp <= 0) fitScore += 10;
      if (vatDeltaPp !== null && vatDeltaPp <= 0) fitScore += 5;
      if (criticalFlags === 0) fitScore += 10;
      else if (criticalFlags === 1) fitScore += 4;
      fitScore = Math.max(0, Math.min(100, fitScore));

      return {
        dossier: d,
        sharedSubBlocs,
        languageMatch,
        languageLabel,
        citRate: d.tax.corporateTaxRate,
        citDeltaPp,
        vatRate: d.tax.vatRate,
        vatDeltaPp,
        sectorRegulator: cleanAuthorityName(sectorRegulator),
        centralBank: d.centralBank.name,
        dataProtection: cleanAuthorityName(d.dataProtection.name),
        criticalFlags,
        totalFlags: relevantFlags.length,
        fitScore,
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore || a.dossier.countryName.localeCompare(b.dossier.countryName));
}

export interface TaxImpactInputs {
  annualRevenueUsd: number;
  profitMarginPct: number;
  repatriateSharePct: number;
  whtRatePct: number;
}

export interface TaxImpactSide {
  citRate: number | null;
  vatRate: number | null;
  preTaxProfitUsd: number;
  corporateTaxUsd: number | null;
  vatCollectedUsd: number | null;
  withholdingTaxUsd: number;
  netRetainedUsd: number | null;
}

export interface TaxImpactResult {
  home: TaxImpactSide;
  target: TaxImpactSide;
  annualCitSavingsUsd: number | null;
  vatCashflowDeltaUsd: number | null;
  netAfterTaxDeltaUsd: number | null;
}

export function calculateTaxImpact(
  brief: LaunchBrief,
  inputs: TaxImpactInputs,
): TaxImpactResult {
  const revenue = Math.max(0, inputs.annualRevenueUsd);
  const margin = Math.max(0, Math.min(100, inputs.profitMarginPct)) / 100;
  const repatriate = Math.max(0, Math.min(100, inputs.repatriateSharePct)) / 100;
  const wht = Math.max(0, Math.min(35, inputs.whtRatePct)) / 100;

  const preTaxProfit = revenue * margin;

  const computeSide = (citRate: number | null, vatRate: number | null, isCrossBorder: boolean): TaxImpactSide => {
    const corpTax = citRate !== null ? preTaxProfit * (citRate / 100) : null;
    const afterCit = corpTax !== null ? preTaxProfit - corpTax : null;
    const whtTax =
      isCrossBorder && afterCit !== null && afterCit > 0 ? afterCit * repatriate * wht : 0;
    const netRetained = afterCit !== null ? afterCit - whtTax : null;
    const vatCollected = vatRate !== null ? revenue * (vatRate / 100) : null;

    return {
      citRate,
      vatRate,
      preTaxProfitUsd: preTaxProfit,
      corporateTaxUsd: corpTax,
      vatCollectedUsd: vatCollected,
      withholdingTaxUsd: whtTax,
      netRetainedUsd: netRetained,
    };
  };

  const homeSide = computeSide(brief.taxes.corporateTax.homeRate, brief.taxes.vat.homeRate, false);
  const targetSide = computeSide(brief.taxes.corporateTax.targetRate, brief.taxes.vat.targetRate, true);

  const annualCitSavingsUsd =
    homeSide.corporateTaxUsd !== null && targetSide.corporateTaxUsd !== null
      ? homeSide.corporateTaxUsd - targetSide.corporateTaxUsd
      : null;
  const vatCashflowDeltaUsd =
    homeSide.vatCollectedUsd !== null && targetSide.vatCollectedUsd !== null
      ? targetSide.vatCollectedUsd - homeSide.vatCollectedUsd
      : null;
  const netAfterTaxDeltaUsd =
    homeSide.netRetainedUsd !== null && targetSide.netRetainedUsd !== null
      ? targetSide.netRetainedUsd - homeSide.netRetainedUsd
      : null;

  return {
    home: homeSide,
    target: targetSide,
    annualCitSavingsUsd,
    vatCashflowDeltaUsd,
    netAfterTaxDeltaUsd,
  };
}

export interface LaunchRoadmapPhase {
  phase: string;
  window: string;
  focus: string;
  tasks: string[];
}

export function buildLaunchRoadmap(brief: LaunchBrief): LaunchRoadmapPhase[] {
  const { target, sector, languages, blocs, taxes } = brief;
  const dpName = cleanAuthorityName(target.dataProtection.name);
  const nonAuShared = blocs.sharedBlocs.filter((b) => !/african union/i.test(b));
  const criticalCount = brief.verifyFlags.filter((f) => f.severity === 'critical').length;

  return [
    {
      phase: 'Phase 1 · Diligence & Entity',
      window: 'Weeks 1–2',
      focus: 'Resolve dossier errors, structure entity, and prepare sworn legal docs',
      tasks: [
        criticalCount > 0
          ? `Clear ${criticalCount} critical Verify-First audit flags before retaining local counsel.`
          : `Confirm generic statutory agency names in ${target.fileName} §4 with local counsel.`,
        `Engage ${taxes.investmentAgency.target.value} to decide local subsidiary vs. foreign branch.`,
        languages.differs
          ? `Translate corporate constitutional docs & contracts (${languages.shiftSummary}).`
          : `Reuse ${languages.sharedOfficial.join(', ')} corporate & commercial legal templates.`,
      ],
    },
    {
      phase: 'Phase 2 · Licensing & Tax',
      window: 'Weeks 3–6',
      focus: 'Secure sector approvals, tax IDs, and central bank FX clearance',
      tasks: [
        `Open ${target.centralBank.name} FX settlement / payment compliance review (${target.overview.currency.value}).`,
        `Register for CIT (${taxes.corporateTax.targetRaw}) and VAT (${taxes.vat.targetRaw}) plus WHT treaty check.`,
        `Submit ${sector} statutory permits (${brief.compliance.targetSteps.slice(0, 2).join('; ')}).`,
      ],
    },
    {
      phase: 'Phase 3 · Data, Security & Border Go-Live',
      window: 'Weeks 7–8',
      focus: 'Harden PII workflows, customs origin filings, and launch audit trails',
      tasks: [
        `Verify registration thresholds with ${dpName} and lock PII encryption & access audit logs.`,
        nonAuShared.length > 0
          ? `File ${nonAuShared.join('/')} Certificate of Origin & SPS manifests for cross-border operations.`
          : `Configure standard third-country import & customs clearance workflows.`,
        `Run pre-launch API IDOR, secrets, and SHA-256 report signing checks before Go-Live.`,
      ],
    },
  ];
}
