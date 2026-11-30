import { cleanAuthorityName } from './launchBrief';
import { screenTargetMarkets } from './marketComparison';
import { CountryDossier, LaunchBrief, SectorName, SourceRef } from './types';

/**
 * ISO 3166-1 numeric codes matching `world-atlas/countries-50m.json`
 * for all 54 African Union dossiers in `africa-regulatory/`.
 */
export const AFRICA_ISO_NUMERIC_BY_ID: Record<string, string> = {
  algeria: '012',
  angola: '024',
  benin: '204',
  botswana: '072',
  'burkina-faso': '854',
  burundi: '108',
  'cabo-verde': '132',
  cameroon: '120',
  'central-african-republic': '140',
  chad: '148',
  comoros: '174',
  'cote-divoire': '384',
  'democratic-republic-of-congo': '180',
  djibouti: '262',
  egypt: '818',
  'equatorial-guinea': '226',
  eritrea: '232',
  eswatini: '748',
  ethiopia: '231',
  gabon: '266',
  gambia: '270',
  ghana: '288',
  guinea: '324',
  'guinea-bissau': '624',
  kenya: '404',
  lesotho: '426',
  liberia: '430',
  libya: '434',
  madagascar: '450',
  malawi: '454',
  mali: '466',
  mauritania: '478',
  mauritius: '480',
  morocco: '504',
  mozambique: '508',
  namibia: '516',
  niger: '562',
  nigeria: '566',
  'republic-of-congo': '178',
  rwanda: '646',
  'sao-tome-and-principe': '678',
  senegal: '686',
  seychelles: '690',
  'sierra-leone': '694',
  somalia: '706',
  'south-africa': '710',
  'south-sudan': '728',
  sudan: '729',
  tanzania: '834',
  togo: '768',
  tunisia: '788',
  uganda: '800',
  zambia: '894',
  zimbabwe: '716',
};

export const AFRICA_DOSSIER_ID_BY_ISO: Record<string, string> = Object.fromEntries(
  Object.entries(AFRICA_ISO_NUMERIC_BY_ID).map(([id, iso]) => [iso, id]),
);

/** Additional continent landmass shapes present in world-atlas 50m */
export const EXTRA_AFRICA_CONTEXT_ISOS = new Set<string>(['732']); // W. Sahara

export interface CommonalityDimension {
  id: string;
  factor: string;
  status: 'aligned' | 'partial' | 'divergent';
  points: number;
  maxPoints: number;
  summary: string;
  source: SourceRef;
}

export interface AfricaMapNode {
  dossier: CountryDossier;
  isoNumeric: string | null;
  role: 'home' | 'target' | 'shared-bloc' | 'other';
  subBlocs: string[];
  sharedWithCorridor: string[];
  sharedWithHome: string[];
  easeFromHome: number;
  citRate: number | null;
  vatRate: number | null;
  languageLabel: string;
  centralBank: string;
}

export interface CorridorStrategyData {
  easeScore: number;
  easeTier: 'High Alignment' | 'Moderate Alignment' | 'Complex Entry';
  commonalities: CommonalityDimension[];
  corridorSharedSubBlocs: string[];
  availableBlocs: string[];
  nodesById: Record<string, AfricaMapNode>;
  nodesByIso: Record<string, AfricaMapNode>;
  fellowBlocMarkets: AfricaMapNode[];
}

function getSubBlocs(dossier: CountryDossier): string[] {
  return dossier.overview.regionalBlocs.value
    .map((b) => b.trim())
    .filter((b) => b.length > 0 && !/african union/i.test(b));
}

export function buildCorridorStrategy(
  brief: LaunchBrief,
  allDossiers: CountryDossier[],
  sector: SectorName = brief.sector,
): CorridorStrategyData {
  const { home, target, taxes, languages, blocs, verifyFlags } = brief;
  const homeSubBlocs = getSubBlocs(home);
  const targetSubBlocs = getSubBlocs(target);
  const corridorSharedSubBlocs = targetSubBlocs.filter((b) =>
    homeSubBlocs.some((hb) => hb.toUpperCase() === b.toUpperCase()),
  );

  // 1. Regional Bloc Alignment (0 - 35)
  let blocPoints = 5;
  let blocStatus: CommonalityDimension['status'] = 'divergent';
  if (corridorSharedSubBlocs.length > 0 && blocs.homeOnlyBlocs.filter((b) => !/african union/i.test(b)).length === 0) {
    blocPoints = 35;
    blocStatus = 'aligned';
  } else if (corridorSharedSubBlocs.length > 0) {
    blocPoints = 26;
    blocStatus = 'partial';
  }

  // 2. Language Alignment (0 - 20)
  const spokenHome = home.overview.dominantSpokenLanguages.value.map((l) => l.toLowerCase());
  const spokenTarget = target.overview.dominantSpokenLanguages.value.map((l) => l.toLowerCase());
  const sharedSpoken = spokenTarget.filter((l) => spokenHome.includes(l));
  let langPoints = 0;
  let langStatus: CommonalityDimension['status'] = 'divergent';
  if (!languages.differs) {
    langPoints = 20;
    langStatus = 'aligned';
  } else if (languages.sharedOfficial.length > 0) {
    langPoints = 14;
    langStatus = 'partial';
  } else if (sharedSpoken.length > 0) {
    langPoints = 8;
    langStatus = 'partial';
  }

  // 3. Central Bank & Currency Alignment (0 - 15)
  const sameCentralBank =
    cleanAuthorityName(home.centralBank.name).toLowerCase() ===
    cleanAuthorityName(target.centralBank.name).toLowerCase();
  const sameCurrency =
    home.overview.currency.value.trim().toLowerCase() ===
    target.overview.currency.value.trim().toLowerCase();
  let fxPoints = 3;
  let fxStatus: CommonalityDimension['status'] = 'divergent';
  if (sameCentralBank && sameCurrency) {
    fxPoints = 15;
    fxStatus = 'aligned';
  } else if (sameCentralBank || sameCurrency) {
    fxPoints = 10;
    fxStatus = 'partial';
  }

  // 4. Tax & VAT Parity (0 - 15)
  let taxPoints = 4;
  if (taxes.corporateTax.deltaPp !== null && taxes.corporateTax.deltaPp <= 0) taxPoints += 6;
  if (taxes.vat.deltaPp !== null && taxes.vat.deltaPp <= 0) taxPoints += 5;
  const taxStatus: CommonalityDimension['status'] =
    taxPoints >= 13 ? 'aligned' : taxPoints >= 9 ? 'partial' : 'divergent';

  // 5. Dossier Clarity / Verify-First Readiness (0 - 15)
  const criticalCount = verifyFlags.filter((f) => f.severity === 'critical').length;
  let clarityPoints = 4;
  if (criticalCount === 0) clarityPoints = 15;
  else if (criticalCount === 1) clarityPoints = 10;
  else if (criticalCount <= 3) clarityPoints = 7;
  const clarityStatus: CommonalityDimension['status'] =
    clarityPoints >= 13 ? 'aligned' : clarityPoints >= 8 ? 'partial' : 'divergent';

  const easeScore = Math.max(
    0,
    Math.min(100, blocPoints + langPoints + fxPoints + taxPoints + clarityPoints),
  );
  const easeTier: CorridorStrategyData['easeTier'] =
    easeScore >= 70 ? 'High Alignment' : easeScore >= 45 ? 'Moderate Alignment' : 'Complex Entry';

  const commonalities: CommonalityDimension[] = [
    {
      id: 'comm-blocs',
      factor: 'Regional Bloc Alignment',
      status: blocStatus,
      points: blocPoints,
      maxPoints: 35,
      summary:
        corridorSharedSubBlocs.length > 0
          ? `Shared ${corridorSharedSubBlocs.join(', ')} corridor (${blocs.corridorSummary}).`
          : `No shared sub-regional trade bloc (${homeSubBlocs.join('/')} vs. ${targetSubBlocs.join('/')}).`,
      source: blocs.targetBlocs.source,
    },
    {
      id: 'comm-language',
      factor: 'Official & Business Language',
      status: langStatus,
      points: langPoints,
      maxPoints: 20,
      summary: languages.shiftSummary,
      source: languages.targetOfficial.source,
    },
    {
      id: 'comm-fx',
      factor: 'Central Bank & Currency',
      status: fxStatus,
      points: fxPoints,
      maxPoints: 15,
      summary: sameCentralBank
        ? `Shared central bank (${target.centralBank.name}) & ${target.overview.currency.value}.`
        : `${home.centralBank.name} (${home.overview.currency.value}) → ${target.centralBank.name} (${target.overview.currency.value}).`,
      source: target.centralBank.source,
    },
    {
      id: 'comm-tax',
      factor: 'Corporate Tax & VAT Parity',
      status: taxStatus,
      points: taxPoints,
      maxPoints: 15,
      summary: `CIT ${taxes.corporateTax.homeRaw} → ${taxes.corporateTax.targetRaw}; VAT ${taxes.vat.homeRaw} → ${taxes.vat.targetRaw}.`,
      source: taxes.vat.targetSource,
    },
    {
      id: 'comm-clarity',
      factor: 'Dossier Verification Clarity',
      status: clarityStatus,
      points: clarityPoints,
      maxPoints: 15,
      summary:
        criticalCount === 0
          ? 'Zero critical template contradictions across active dossiers.'
          : `${criticalCount} critical Verify-First flag(s) to confirm with named authorities.`,
      source: verifyFlags[0]?.source || target.centralBank.source,
    },
  ];

  const screened = screenTargetMarkets(home, allDossiers, sector);
  const screenedMap = new Map(screened.map((row) => [row.dossier.id, row]));

  const blocSet = new Set<string>();
  for (const b of [...homeSubBlocs, ...targetSubBlocs]) {
    blocSet.add(b);
  }

  const nodesById: Record<string, AfricaMapNode> = {};
  const nodesByIso: Record<string, AfricaMapNode> = {};

  const computeCandidateEase = (d: CountryDossier, screenRow: ReturnType<typeof screenTargetMarkets>[number] | undefined): number => {
    if (d.id === home.id) return 100;
    if (d.id === target.id) return easeScore;

    const dSubBlocs = getSubBlocs(d);
    const sharedWithH = dSubBlocs.filter((b) =>
      homeSubBlocs.some((hb) => hb.toUpperCase() === b.toUpperCase()),
    );
    const hOnly = homeSubBlocs.filter(
      (hb) => !dSubBlocs.some((b) => b.toUpperCase() === hb.toUpperCase()),
    );
    let bPts = 5;
    if (sharedWithH.length > 0 && hOnly.length === 0) bPts = 35;
    else if (sharedWithH.length > 0) bPts = 26;

    let lPts = 0;
    if (screenRow?.languageMatch === 'identical') lPts = 20;
    else if (screenRow?.languageMatch === 'partial') lPts = 14;
    else {
      const dSpoken = d.overview.dominantSpokenLanguages.value.map((l) => l.toLowerCase());
      if (dSpoken.some((l) => spokenHome.includes(l))) lPts = 8;
    }

    const sameCb =
      cleanAuthorityName(home.centralBank.name).toLowerCase() ===
      cleanAuthorityName(d.centralBank.name).toLowerCase();
    const sameCurr =
      home.overview.currency.value.trim().toLowerCase() ===
      d.overview.currency.value.trim().toLowerCase();
    const fPts = sameCb && sameCurr ? 15 : sameCb || sameCurr ? 10 : 3;

    let tPts = 4;
    if (screenRow?.citDeltaPp !== null && screenRow?.citDeltaPp !== undefined && screenRow.citDeltaPp <= 0) tPts += 6;
    if (screenRow?.vatDeltaPp !== null && screenRow?.vatDeltaPp !== undefined && screenRow.vatDeltaPp <= 0) tPts += 5;

    const crit = screenRow?.criticalFlags ?? 2;
    const cPts = crit === 0 ? 15 : crit === 1 ? 10 : crit <= 3 ? 7 : 4;

    return Math.max(0, Math.min(100, bPts + lPts + fPts + tPts + cPts));
  };

  for (const d of allDossiers) {
    const subBlocs = getSubBlocs(d);
    const sharedWithHome = subBlocs.filter((b) =>
      homeSubBlocs.some((hb) => hb.toUpperCase() === b.toUpperCase()),
    );
    const sharedWithCorridor = subBlocs.filter((b) =>
      corridorSharedSubBlocs.some((cb) => cb.toUpperCase() === b.toUpperCase()),
    );
    const isoNumeric = AFRICA_ISO_NUMERIC_BY_ID[d.id] || null;
    const screenRow = screenedMap.get(d.id);

    let role: AfricaMapNode['role'] = 'other';
    if (d.id === home.id) role = 'home';
    else if (d.id === target.id) role = 'target';
    else if (sharedWithCorridor.length > 0 || (corridorSharedSubBlocs.length === 0 && sharedWithHome.length > 0)) {
      role = 'shared-bloc';
    }

    const node: AfricaMapNode = {
      dossier: d,
      isoNumeric,
      role,
      subBlocs,
      sharedWithCorridor,
      sharedWithHome,
      easeFromHome: computeCandidateEase(d, screenRow),
      citRate: d.tax.corporateTaxRate,
      vatRate: d.tax.vatRate,
      languageLabel:
        d.id === home.id
          ? `Base (${d.overview.officialLanguages.value.join(', ')})`
          : (screenRow?.languageLabel ?? d.overview.officialLanguages.value.join(', ')),
      centralBank: d.centralBank.name,
    };

    nodesById[d.id] = node;
    if (isoNumeric) {
      nodesByIso[isoNumeric] = node;
    }
  }

  // Sort common regional blocs cleanly
  for (const d of allDossiers) {
    for (const b of getSubBlocs(d)) {
      if (['SADC', 'EAC', 'COMESA', 'ECOWAS', 'WAEMU', 'CEMAC', 'Arab League', 'AMU', 'ECCAS', 'IGAD'].includes(b)) {
        blocSet.add(b);
      }
    }
  }

  const availableBlocs = Array.from(blocSet).sort((a, b) => {
    const aShared = corridorSharedSubBlocs.includes(a) ? 0 : 1;
    const bShared = corridorSharedSubBlocs.includes(b) ? 0 : 1;
    if (aShared !== bShared) return aShared - bShared;
    return a.localeCompare(b);
  });

  const fellowBlocMarkets = Object.values(nodesById)
    .filter((n) => n.dossier.id !== home.id && n.dossier.id !== target.id && n.sharedWithCorridor.length > 0)
    .sort((a, b) => b.easeFromHome - a.easeFromHome || a.dossier.countryName.localeCompare(b.dossier.countryName));

  return {
    easeScore,
    easeTier,
    commonalities,
    corridorSharedSubBlocs,
    availableBlocs,
    nodesById,
    nodesByIso,
    fellowBlocMarkets,
  };
}
