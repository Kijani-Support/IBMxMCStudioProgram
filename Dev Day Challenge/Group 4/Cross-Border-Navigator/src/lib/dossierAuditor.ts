import { CountryDossier, SectorName, VerifyFlag } from './types';

const KNOWN_BLOC_TOKENS = [
  'WAEMU',
  'UEMOA',
  'ECOWAS',
  'EAC',
  'SADC',
  'COMESA',
  'CEMAC',
  'IGAD',
  'ECCAS',
  'AMU',
  'UMA',
];

export function normalizeBlocToken(bloc: string): string {
  return bloc.trim().toUpperCase();
}

export function getBlocsInText(text: string): string[] {
  const upper = text.toUpperCase();
  return KNOWN_BLOC_TOKENS.filter((token) =>
    new RegExp(`\\b${token}\\b`, 'i').test(upper),
  );
}

export function cleanAuthorityName(raw: string): string {
  return raw
    .replace(/;\s*verify[^)]*\)/gi, ')')
    .replace(/;\s*verify.*$/i, '')
    .replace(/\(\s*\)/g, '')
    .trim();
}

export function auditSingleDossier(
  dossier: CountryDossier,
  activeSector: SectorName,
): VerifyFlag[] {
  const flags: VerifyFlag[] = [];
  const file = dossier.fileName;
  const country = dossier.countryName;

  // 1. Check Section 4 Fintech for VAT/Tax percentage bleed & wrong licensing authority
  const fintechEntry = dossier.sectorCompliance['Fintech'];
  if (fintechEntry) {
    const pctMatch = fintechEntry.rawText.match(
      /data protection registration\s*\((\d+(?:\.\d+)?)%\)/i,
    );
    if (pctMatch) {
      const leakedPct = Number(pctMatch[1]);
      const matchesVat = dossier.tax.vatRate !== null && leakedPct === dossier.tax.vatRate;
      flags.push({
        id: `${dossier.id}-fintech-pct-bleed`,
        country,
        fileName: file,
        severity: 'critical',
        category: 'template-bleed',
        sectorScope: 'Fintech',
        title: `VAT rate (${leakedPct}%) leaked into Fintech data protection registration`,
        explanation: matchesVat
          ? `Section 4 writes "data protection registration (${leakedPct}%)", which matches ${country}'s Standard VAT rate (${dossier.tax.vatRaw} in §5). Data protection registration is not a ${leakedPct}% turnover/VAT tax.`
          : `Section 4 writes "data protection registration (${leakedPct}%)", an unexplained percentage likely injected by template variable substitution.`,
        recommendation: `Verify actual statutory registration fees with ${cleanAuthorityName(dossier.dataProtection.name)} rather than budgeting ${leakedPct}%.`,
        source: fintechEntry.source,
      });
    }

    const dpCoreName = dossier.dataProtection.name.split(/[;(]/)[0].trim();
    if (
      dpCoreName &&
      dpCoreName !== 'Not specified' &&
      fintechEntry.rawText.toLowerCase().includes(dpCoreName.toLowerCase()) &&
      /licensing for payments and lending/i.test(fintechEntry.rawText)
    ) {
      flags.push({
        id: `${dossier.id}-fintech-wrong-regulator`,
        country,
        fileName: file,
        severity: 'critical',
        category: 'wrong-regulator',
        sectorScope: 'Fintech',
        title: `Data protection body (${dpCoreName}) listed for Fintech payments/lending licensing`,
        explanation: `Section 4 names "${dpCoreName}" for "licensing for payments and lending", contradicting Section 2 which states that ${dossier.centralBank.name} is the central bank responsible for payment and lending licensing.`,
        recommendation: `Engage ${dossier.centralBank.name} for payment/lending licenses and ${dpCoreName} separately for data protection compliance.`,
        source: fintechEntry.source,
      });
    }
  }

  // 2. Check Section 4 Energy & manufacturing for Corporate Tax percentage bleed
  const energyEntry = dossier.sectorCompliance['Energy & manufacturing'];
  if (energyEntry) {
    const energyLeakMatch = energyEntry.rawText.match(/Energy regulator:\s*(\d+(?:\.\d+)?%[^;]*)/i);
    if (energyLeakMatch) {
      flags.push({
        id: `${dossier.id}-energy-cit-bleed`,
        country,
        fileName: file,
        severity: 'critical',
        category: 'template-bleed',
        sectorScope: 'Energy & manufacturing',
        title: `Corporate tax rate (${energyLeakMatch[1].trim()}) substituted for Energy regulator name`,
        explanation: `Section 4 states "Energy regulator: ${energyLeakMatch[1].trim()}", which is ${country}'s corporate income tax value from Section 5 (${dossier.tax.corporateTaxRaw}) instead of Section 3's named authority (${dossier.energySector.regulator}).`,
        recommendation: `Use ${dossier.energySector.regulator} (from §3) as the energy regulator and treat ${energyLeakMatch[1].trim()} strictly as corporate tax (§5).`,
        source: energyEntry.source,
      });
    }
  }

  // 3. Check Section 2 regional harmonisation boilerplate vs Section 1 declared blocs
  if (dossier.regionalHarmonisationNote) {
    const mentionedBlocs = getBlocsInText(dossier.regionalHarmonisationNote.value);
    const declaredBlocs = dossier.overview.regionalBlocs.value.map(normalizeBlocToken);
    const mismatched = mentionedBlocs.filter((b) => !declaredBlocs.includes(b));
    if (mismatched.length > 0) {
      flags.push({
        id: `${dossier.id}-bloc-mismatch`,
        country,
        fileName: file,
        severity: 'critical',
        category: 'bloc-mismatch',
        sectorScope: 'All',
        title: `Section 2 cites regional blocs (${mismatched.join(', ')}) that ${country} does not belong to`,
        explanation: `Section 2 references "${mismatched.join('/')}" harmonisation, but Section 1 lists ${country}'s actual blocs as: ${dossier.overview.regionalBlocs.value.join(', ')}. This is unedited regional boilerplate.`,
        recommendation: `Ignore ${mismatched.join('/')} framework claims for ${country}; verify rules strictly under ${dossier.overview.regionalBlocs.value.join(', ')}.`,
        source: dossier.regionalHarmonisationNote.source,
      });
    }
  }

  // 4. Check generic / unnamed statutory authorities in Section 4
  const activeCompliance = dossier.sectorCompliance[activeSector];
  if (activeCompliance) {
    const genericPatterns = [
      {
        regex: /Ministry of Agriculture and plant-health authority/i,
        label: 'unnamed Ministry of Agriculture & plant-health authority',
      },
      { regex: /Ministry of Health\b/i, label: 'generic Ministry of Health / medicines board' },
      { regex: /Ministry of Education\b/i, label: 'generic Ministry of Education' },
      {
        regex: /National revenue authority/i,
        label: 'unnamed national revenue authority & consumer-protection authority',
      },
    ];
    for (const pat of genericPatterns) {
      if (pat.regex.test(activeCompliance.rawText)) {
        flags.push({
          id: `${dossier.id}-${activeSector}-unnamed-agency`,
          country,
          fileName: file,
          severity: 'warning',
          category: 'incomplete-agency',
          sectorScope: activeSector,
          title: `${activeSector} regulator is a generic placeholder (${pat.label})`,
          explanation: `Unlike Central Bank (§2) or Energy (§3), Section 4 does not name ${country}'s actual statutory ${activeSector.toLowerCase()} agencies, permit categories, or fee schedules.`,
          recommendation: `Confirm the exact statutory agency name, phytosanitary/sector permit fees, and timelines with ${dossier.tax.investmentAgency.value} or local counsel before filing.`,
          source: activeCompliance.source,
        });
        break;
      }
    }
  }

  // 5. Check explicit "verify" markers in Data Protection & Tax considerations
  if (/verify/i.test(dossier.dataProtection.rawText)) {
    flags.push({
      id: `${dossier.id}-dp-verify`,
      country,
      fileName: file,
      severity: 'warning',
      category: 'verify-marker',
      sectorScope: 'All',
      title: `Data protection authority status unconfirmed (${dossier.dataProtection.name})`,
      explanation: `Section 2 explicitly flags "${dossier.dataProtection.name}" and warns to confirm the current regulator and registration thresholds before launching.`,
      recommendation: `Confirm whether registration thresholds apply to your customer/farmer data workflows in ${country}.`,
      source: dossier.dataProtection.source,
    });
  }

  if (/verify per treaty|where enacted|verify against/i.test(dossier.tax.considerations.value)) {
    flags.push({
      id: `${dossier.id}-tax-treaty-generic`,
      country,
      fileName: file,
      severity: 'info',
      category: 'verify-marker',
      sectorScope: 'All',
      title: `Withholding tax (5–15%) & digital-service tax rules are generic ranges`,
      explanation: `Section 5 provides a generic "commonly 5–15%, verify per treaty" range and mentions "digital-service taxes where enacted" without ${country}-specific statutory rates.`,
      recommendation: `Verify actual ${country} dividend/service withholding rates and any bilateral tax treaty before structuring cross-border invoicing.`,
      source: dossier.tax.considerations.source,
    });
  }

  // 6. Citation key playbook bleed
  if (
    dossier.citationKey &&
    /Energy Playbook/i.test(dossier.citationKey.value) &&
    activeSector !== 'Energy & manufacturing'
  ) {
    flags.push({
      id: `${dossier.id}-citation-energy-playbook`,
      country,
      fileName: file,
      severity: 'info',
      category: 'citation-bleed',
      sectorScope: 'All',
      title: `Dossier citation key references "Sita Sector Energy Playbook"`,
      explanation: `The header citation line instructs citing this file in the "Sita Sector Energy Playbook", confirming the underlying template originated from an energy-focused draft.`,
      recommendation: `Treat non-energy sector rows in §4 as baseline scaffolding requiring primary verification.`,
      source: dossier.citationKey.source,
    });
  }

  return flags;
}
