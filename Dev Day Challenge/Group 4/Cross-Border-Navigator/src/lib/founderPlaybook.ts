import { cleanAuthorityName } from './dossierAuditor';
import { buildRequiredDocuments, RequiredDocumentItem } from './requiredDocuments';
import {
  buildDynamicVulnerabilityMarkdown,
  buildSecurityAuditFindings,
  SecurityAuditFinding,
} from './securityAudit';
import { LaunchBrief, SourceRef } from './types';

export {
  buildDynamicVulnerabilityMarkdown,
  buildRequiredDocuments,
  buildSecurityAuditFindings,
};
export type { RequiredDocumentItem, SecurityAuditFinding };

export interface PlaybookChecklistSection {
  title: string;
  items: { id: string; text: string; source?: SourceRef }[];
}

export function buildPlaybookChecklistSections(brief: LaunchBrief): PlaybookChecklistSection[] {
  const { home, target, sector, taxes, languages, blocs } = brief;
  const dpName = cleanAuthorityName(target.dataProtection.name);
  const nonAuShared = blocs.sharedBlocs.filter((b) => !/african union/i.test(b));

  const sectorSpecificRegItems: { id: string; text: string; source?: SourceRef }[] = [
    {
      id: 'reg-cb',
      text: `Confirm ${target.centralBank.name} rules for ${target.overview.currency.value} settlement, FX repatriation, and any payment/credit licensing.`,
      source: target.centralBank.source,
    },
    {
      id: 'reg-dp',
      text: `Verify operational status and registration thresholds with ${dpName} before processing user PII at scale.`,
      source: target.dataProtection.source,
    },
    {
      id: 'reg-ipa',
      text: `Evaluate entity setup (local subsidiary vs. branch) and incentive eligibility with ${taxes.investmentAgency.target.value}.`,
      source: taxes.investmentAgency.target.source,
    },
  ];

  brief.compliance.targetSteps.forEach((step, idx) => {
    sectorSpecificRegItems.push({
      id: `reg-sec-${idx}`,
      text: `Complete ${sector} §4 requirement: ${step.charAt(0).toUpperCase() + step.slice(1)} (confirm exact statutory agency name & fees).`,
      source: brief.compliance.targetSource,
    });
  });

  return [
    {
      title: '6. Regulatory & Licensing Checklist',
      items: sectorSpecificRegItems,
    },
    {
      title: '7. Product, Data & Integration Checklist',
      items: [
        {
          id: 'prod-model',
          text: `Implement ${sector} core compliance ledger (entity/customer KYC, transaction/shipment tracking, and immutable report artifacts).`,
        },
        {
          id: 'prod-lang',
          text: languages.differs
            ? `Adapt product UI, contracts, and labels: ${languages.shiftSummary} (spoken locally: ${languages.targetSpoken.value.join(', ')}).`
            : `Reuse ${languages.sharedOfficial.join(', ')} product contracts and regulatory templates; localize field copy where needed.`,
          source: languages.targetOfficial.source,
        },
        {
          id: 'prod-bloc',
          text:
            nonAuShared.length > 0
              ? `Configure cross-border workflows for shared ${nonAuShared.join(', ')} protocols (do not apply exited ${blocs.homeOnlyBlocs.filter((b) => !/african union/i.test(b)).join(', ') || 'home-only'} permits in ${target.countryName}).`
              : `Configure standard third-country import/service compliance (${home.countryName} and ${target.countryName} share no sub-regional trade bloc).`,
          source: blocs.targetBlocs.source,
        },
        {
          id: 'prod-audit',
          text: 'Automate scheduled compliance/tax reporting pipelines with repeatable ETL and tamper-evident audit logs.',
        },
      ],
    },
    {
      title: '8. Security & Data-Protection Checklist',
      items: [
        {
          id: 'sec-keys',
          text: 'Keep API keys, database URLs, and signing secrets out of version control (.env excluded via .gitignore); run mock-first in dev.',
        },
        {
          id: 'sec-rbac',
          text: 'Enforce role-based authorization and ownership checks on every customer, shipment/loan, and report endpoint.',
        },
        {
          id: 'sec-pii',
          text: `Encrypt PII at rest and in transit, and maintain access logs on who/what/when read regulated data (${dpName} readiness).`,
        },
        {
          id: 'sec-sign',
          text: 'Fingerprint/hash generated regulatory & tax submission artifacts so post-generation tampering is detectable.',
        },
      ],
    },
    {
      title: '9. Tax & Finance Checklist',
      items: [
        {
          id: 'tax-cit',
          text: `Register for Corporate Income Tax (${taxes.corporateTax.targetRaw} in ${target.countryName} vs. ${taxes.corporateTax.homeRaw} in ${home.countryName}).`,
          source: taxes.corporateTax.targetSource,
        },
        {
          id: 'tax-vat',
          text: `Configure billing/ERP for Standard VAT (${taxes.vat.targetRaw} in ${target.countryName}; ${taxes.vat.deltaSummary}).`,
          source: taxes.vat.targetSource,
        },
        {
          id: 'tax-wht',
          text: 'Verify bilateral withholding tax rates (5–15% generic baseline in §5), transfer-pricing files, and any enacted digital-service taxes.',
          source: taxes.considerations.target.source,
        },
      ],
    },
  ];
}

export function buildDynamicChecklistMarkdown(brief: LaunchBrief): string {
  const { home, target, sector, taxes, languages, blocs } = brief;
  const sections = buildPlaybookChecklistSections(brief);
  const docs = buildRequiredDocuments(brief);

  const lines: string[] = [
    `# Cross-Border ${sector} — ${home.countryName} → ${target.countryName} — Launch Checklist & Guidelines`,
    ``,
    `> Planning baseline generated from \`${home.fileName}\` and \`${target.fileName}\`. Verify every figure with the named authority before acting. Not legal, tax, or financial advice.`,
    ``,
    `## 1. Working Frame`,
    `- **Route**: ${home.countryName} (Home) → ${target.countryName} (Target)`,
    `- **Sector**: ${sector}`,
    `- **Regional Bloc Angle**: ${blocs.corridorSummary}`,
    ``,
    `## 2. Country & Sector Fundamentals — ${target.countryName} vs. ${home.countryName}`,
    `| Item | ${home.countryName} (${home.fileName}) | ${target.countryName} (${target.fileName}) | Verify with |`,
    `| --- | --- | --- | --- |`,
    `| Central bank | ${home.centralBank.name} | ${target.centralBank.name} | ${target.centralBank.name} |`,
    `| Data protection | ${home.dataProtection.name} | ${target.dataProtection.name} | ${cleanAuthorityName(target.dataProtection.name)} |`,
    `| Sector regulator (${sector}) | ${brief.regulators[2]?.homeName || 'See §4'} | ${brief.regulators[2]?.targetName || 'See §4'} | Named statutory agency |`,
    `| Blocs | ${blocs.homeBlocs.value.join('; ')} | ${blocs.targetBlocs.value.join('; ')} | Regional trade secretariat |`,
    `| Corporate income tax | ${taxes.corporateTax.homeRaw} | ${taxes.corporateTax.targetRaw} | ${target.countryName} revenue authority |`,
    `| VAT / sales tax | ${taxes.vat.homeRaw} | ${taxes.vat.targetRaw} (${taxes.vat.deltaSummary}) | ${target.countryName} revenue authority |`,
    `| Official / business language | ${languages.homeOfficial.value.join(', ')} | ${languages.targetOfficial.value.join(', ')} | ${languages.shiftSummary} |`,
    `| Investment promotion | ${taxes.investmentAgency.home.value} | ${taxes.investmentAgency.target.value} | ${taxes.investmentAgency.target.value} |`,
    ``,
    `## 3. Core Compliance Data Model`,
    `\`\`\``,
    `EntityRegistration (entity_id PK, home_country, target_country, agency_ref, status)`,
    `ComplianceFiling (filing_id PK, sector, regulator, period, due_date, status, artifact_sha256)`,
    `TaxLedger (entry_id PK, cit_rate, vat_rate, withholding_rate, currency)`,
    `AuditLog (log_id PK, actor, action, target_ref, timestamp)`,
    `\`\`\``,
    ``,
    `## 4. Required Documents Pack (${docs.length} items)`,
    ...docs.map(
      (d) =>
        `- [ ] **${d.title}** (${d.category}) — *Authority:* ${d.issuingAuthority} · *Source:* ${d.source.file} ${d.source.section} L${d.source.line}`,
    ),
    ``,
    ...sections.flatMap((sec) => [
      `## ${sec.title}`,
      ...sec.items.map(
        (it) =>
          `- [ ] ${it.text}${it.source ? ` *(${it.source.file} ${it.source.section} L${it.source.line})*` : ''}`,
      ),
      ``,
    ]),
    `## 10. Expansion & Verify-First Notes`,
    ...brief.verifyFlags.slice(0, 6).map(
      (f) =>
        `- **[${f.severity.toUpperCase()}] ${f.title}** *(${f.source.file} L${f.source.line})*: ${f.recommendation}`,
    ),
  ];

  return lines.join('\n');
}
