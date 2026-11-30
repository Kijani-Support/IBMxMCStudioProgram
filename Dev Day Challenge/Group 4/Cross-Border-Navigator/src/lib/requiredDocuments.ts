import { cleanAuthorityName } from './dossierAuditor';
import { LaunchBrief, SourceRef } from './types';

export interface RequiredDocumentItem {
  id: string;
  category:
    | 'Corporate & Investment'
    | 'Tax & FX Banking'
    | 'Sector & Border Permits'
    | 'Language & Translation'
    | 'Data Protection & Security';
  title: string;
  issuingAuthority: string;
  purpose: string;
  triggerReason: string;
  source: SourceRef;
}

export function buildRequiredDocuments(brief: LaunchBrief): RequiredDocumentItem[] {
  const { home, target, sector, languages, blocs, taxes } = brief;
  const docs: RequiredDocumentItem[] = [];

  // 1. Corporate & Investment
  docs.push(
    {
      id: `doc-${target.id}-incorp`,
      category: 'Corporate & Investment',
      title: `Certificate of Incorporation / Foreign Company Registration in ${target.countryName}`,
      issuingAuthority: `Corporate Registry (${target.countryName})`,
      purpose: `Establish legal standing for a local subsidiary or registered branch (as flagged in §5 tax-planning considerations).`,
      triggerReason: `Required for holding-structure decision (subsidiary vs. branch) in ${target.countryName}.`,
      source: taxes.considerations.target.source,
    },
    {
      id: `doc-${target.id}-board-res`,
      category: 'Corporate & Investment',
      title: `Parent Company Board Resolution & Constitutional Docs (${home.countryName})`,
      issuingAuthority: `${home.countryName} Corporate Secretary / Registry`,
      purpose: `Authorizes cross-border expansion, bank account opening, and appointment of local resident directors.`,
      triggerReason: `Cross-border expansion from ${home.countryName} into ${target.countryName}.`,
      source: home.overview.capital.source,
    },
    {
      id: `doc-${target.id}-ipa`,
      category: 'Corporate & Investment',
      title: `Investment Registration & Incentive Application (${taxes.investmentAgency.target.value})`,
      issuingAuthority: taxes.investmentAgency.target.value,
      purpose: `Unlock available incentives: ${taxes.incentives.target.value.join('; ') || 'See §5'}.`,
      triggerReason: `Named investment promotion agency in ${target.fileName} §5.`,
      source: taxes.investmentAgency.target.source,
    },
  );

  // 2. Tax & FX Banking
  docs.push(
    {
      id: `doc-${target.id}-tax-vat`,
      category: 'Tax & FX Banking',
      title: `Taxpayer Registration (CIT ${taxes.corporateTax.targetRaw} & VAT ${taxes.vat.targetRaw})`,
      issuingAuthority: `${target.countryName} National Revenue Authority`,
      purpose: `Enable compliant local invoicing (${taxes.vat.deltaSummary}) and corporate tax filings.`,
      triggerReason: `CIT (${taxes.corporateTax.targetRaw}) and VAT (${taxes.vat.targetRaw}) specified in ${target.fileName} §5.`,
      source: taxes.vat.targetSource,
    },
    {
      id: `doc-${target.id}-fx-bank`,
      category: 'Tax & FX Banking',
      title: `Central Bank FX / Cross-Border Settlement Mandate (${target.centralBank.name})`,
      issuingAuthority: target.centralBank.name,
      purpose: `Support ${target.overview.currency.value} operations and dividend/royalty repatriation.`,
      triggerReason: `${target.countryName} operates under ${target.centralBank.name} (${target.overview.currency.value}).`,
      source: target.centralBank.source,
    },
    {
      id: `doc-${target.id}-wht-dta`,
      category: 'Tax & FX Banking',
      title: `Transfer Pricing File & Bilateral Withholding Tax / DTA Assessment`,
      issuingAuthority: `${home.countryName} & ${target.countryName} Tax Advisors`,
      purpose: `Document intercompany pricing and verify withholding tax (dossier cites generic 5–15% range).`,
      triggerReason: `Intercompany flows between ${home.countryName} and ${target.countryName}.`,
      source: taxes.considerations.target.source,
    },
  );

  // 3. Sector & Border Permits
  const secSource = brief.compliance.targetSource;
  if (sector === 'Agritech') {
    docs.push(
      {
        id: `doc-${target.id}-agro-phyto`,
        category: 'Sector & Border Permits',
        title: `Phytosanitary & Plant-Health Import/Export Permit`,
        issuingAuthority: `${target.countryName} Ministry of Agriculture & Plant-Health Authority (verify exact statutory agency)`,
        purpose: `Certify cross-border produce, seeds, or agricultural inputs at customs posts.`,
        triggerReason: `Explicitly required in ${target.fileName} §4 Agritech row.`,
        source: secSource,
      },
      {
        id: `doc-${target.id}-agro-land`,
        category: 'Sector & Border Permits',
        title: `Agricultural Land Use, Warehouse Lease & Tenure Diligence Pack`,
        issuingAuthority: `${target.countryName} Lands / Local Authority`,
        purpose: `Verify legal title or lease rights for aggregation hubs, cold storage, or outgrower land.`,
        triggerReason: `"Land use and lease diligence" required in ${target.fileName} §4 Agritech row.`,
        source: secSource,
      },
    );
  } else if (sector === 'Fintech') {
    docs.push(
      {
        id: `doc-${target.id}-fin-license`,
        category: 'Sector & Border Permits',
        title: `Payment / Lending License Application (${target.centralBank.name})`,
        issuingAuthority: target.centralBank.name,
        purpose: `Authorize payment processing, wallet, or lending products (note: §4 mistakenly swaps DP authority).`,
        triggerReason: `Required in ${target.fileName} §2 Central Bank guidance.`,
        source: target.centralBank.source,
      },
      {
        id: `doc-${target.id}-fin-aml`,
        category: 'Sector & Border Permits',
        title: `AML/CFT Compliance Manual, KYC Tiers & Consumer-Credit Disclosure Pack`,
        issuingAuthority: `${target.centralBank.name} / Financial Intelligence Unit`,
        purpose: `Demonstrate transaction monitoring, suspicious activity reporting, and fee transparency.`,
        triggerReason: `AML/CFT registration & consumer-credit rules in ${target.fileName} §2 & §4.`,
        source: secSource,
      },
    );
  } else if (sector === 'Healthtech') {
    docs.push({
      id: `doc-${target.id}-health-moh`,
      category: 'Sector & Border Permits',
      title: `Ministry of Health Service Approval & Medicines / Medical Device Registration`,
      issuingAuthority: `${target.countryName} Ministry of Health & Pharmacy/Medicines Board`,
      purpose: `Approve telehealth/clinical services, pharmaceuticals, or medical devices.`,
      triggerReason: `Required in ${target.fileName} §4 Healthtech row.`,
      source: secSource,
    });
  } else if (sector === 'Edtech') {
    docs.push({
      id: `doc-${target.id}-ed-accred`,
      category: 'Sector & Border Permits',
      title: `Curriculum Accreditation & IP / Content Licensing Pack`,
      issuingAuthority: `${target.countryName} Ministry of Education`,
      purpose: `Accredit educational content and confirm copyright/licensing for local schools.`,
      triggerReason: `Required in ${target.fileName} §4 Edtech row.`,
      source: secSource,
    });
  } else if (sector === 'Retail & ecommerce') {
    docs.push({
      id: `doc-${target.id}-retail-standards`,
      category: 'Sector & Border Permits',
      title: `Standards Bureau Product Compliance & Consumer-Protection Registration`,
      issuingAuthority: `${target.countryName} Standards Bureau & Consumer Protection Authority`,
      purpose: `Certify product safety/labeling and register consumer refund/complaint terms.`,
      triggerReason: `Required in ${target.fileName} §4 Retail & ecommerce row.`,
      source: secSource,
    });
  } else {
    docs.push({
      id: `doc-${target.id}-energy-license`,
      category: 'Sector & Border Permits',
      title: `Generation/Utility License (${target.energySector.regulator}) & EIA Clearance`,
      issuingAuthority: target.energySector.regulator,
      purpose: `Cover licensing thresholds, tariff structure, interconnection, and Environmental Impact Assessment.`,
      triggerReason: `Required in ${target.fileName} §3 and §4 Energy & manufacturing row.`,
      source: target.energySector.source,
    });
  }

  const nonAuShared = blocs.sharedBlocs.filter((b) => !/african union/i.test(b));
  docs.push({
    id: `doc-${target.id}-bloc-origin`,
    category: 'Sector & Border Permits',
    title:
      nonAuShared.length > 0
        ? `${nonAuShared.join(' / ')} Certificate of Origin & Cross-Border Customs Manifest`
        : `Third-Country Customs Import Permit & Tariff Declaration`,
    issuingAuthority: `${home.countryName} & ${target.countryName} Customs / Trade Chamber`,
    purpose:
      nonAuShared.length > 0
        ? `Claim preferential tariff treatment under shared ${nonAuShared.join(', ')} rules instead of non-shared bloc permits.`
        : `Clear goods across borders without a shared sub-regional trade bloc.`,
    triggerReason: `Bloc corridor: ${blocs.corridorSummary}.`,
    source: blocs.targetBlocs.source,
  });

  // 4. Language & Translation
  if (languages.differs) {
    docs.push({
      id: `doc-${target.id}-lang-sworn`,
      category: 'Language & Translation',
      title:
        languages.addedOfficial.length > 0
          ? `Sworn Legal Translation into ${languages.addedOfficial.join(', ')}`
          : `Re-issued ${languages.targetOfficial.value.join('/')} Contracts & Packaging (Replacing ${languages.droppedOfficial.join(', ')})`,
      issuingAuthority: `Certified Legal Translator (${target.countryName})`,
      purpose: languages.operationalImpact,
      triggerReason: `Official language shift: ${languages.homeOfficial.value.join(', ')} → ${languages.targetOfficial.value.join(', ')}.`,
      source: languages.targetOfficial.source,
    });
  }

  // 5. Data Protection & Security
  const dpAuthority = cleanAuthorityName(target.dataProtection.name);
  docs.push(
    {
      id: `doc-${target.id}-dp-reg`,
      category: 'Data Protection & Security',
      title: `Data Controller / Processor Registration (${dpAuthority})`,
      issuingAuthority: dpAuthority,
      purpose:
        sector === 'Edtech'
          ? `Register consumer & minors' data processing workflows and verify statutory thresholds.`
          : sector === 'Healthtech'
            ? `Register sensitive health data processing and explicit patient consent flows.`
            : `Verify operational status and register consumer/partner PII processing thresholds.`,
      triggerReason: `Data protection requirement in ${target.fileName} §2.`,
      source: target.dataProtection.source,
    },
    {
      id: `doc-${target.id}-sec-audit`,
      category: 'Data Protection & Security',
      title: `PII Encryption, Access Audit Log & Breach Notification SOP`,
      issuingAuthority: `Internal Security / Compliance Lead`,
      purpose: `Demonstrate technical safeguards, least-privilege access logging, and breach response.`,
      triggerReason: `Required for defensible data-protection compliance in ${target.countryName}.`,
      source: target.dataProtection.source,
    },
  );

  return docs;
}
