import { sha256Hex } from './integrity';
import { LaunchBrief } from './types';

export function exportBriefToMarkdown(
  brief: LaunchBrief,
  aiSummary?: string | null,
  verifiedFlags?: Record<string, { verified: boolean; note: string }>,
): string {
  const { home, target, sector } = brief;
  const lines: string[] = [
    `# Cross-Border Launch Brief: ${home.countryName} → ${target.countryName} (${sector})`,
    ``,
    `> Planning reference generated directly from \`${home.fileName}\` and \`${target.fileName}\`. Not legal, tax, or financial advice.`,
    ``,
  ];

  if (aiSummary) {
    lines.push(`## Executive Plain-Language Summary`, ``, aiSummary.trim(), ``);
  }

  lines.push(
    `## 1. Regulators to Engage`,
    `| Role | ${home.countryName} (${home.fileName}) | ${target.countryName} (${target.fileName}) | Founder Action |`,
    `| --- | --- | --- | --- |`,
    ...brief.regulators.map(
      (r) =>
        `| ${r.role} | ${r.homeName} *(source: ${r.homeSource.file} ${r.homeSource.section})* | ${r.targetName} *(source: ${r.targetSource.file} ${r.targetSource.section})* | ${r.founderAction} |`,
    ),
    ``,
    `## 2. Sector Compliance Steps (${sector})`,
    `- **Target (${target.countryName})** *(source: ${brief.compliance.targetSource.file} ${brief.compliance.targetSource.section}, line ${brief.compliance.targetSource.line})*:`,
    ...brief.compliance.targetSteps.map((s, idx) => `  ${idx + 1}. ${s}`),
    `- **Home baseline (${home.countryName})** *(source: ${brief.compliance.homeSource.file} ${brief.compliance.homeSource.section}, line ${brief.compliance.homeSource.line})*: ${brief.compliance.homeRaw}`,
    ``,
    `## 3. Tax & Investment Differences`,
    `| Item | ${home.countryName} | ${target.countryName} | Difference |`,
    `| --- | --- | --- | --- |`,
    `| Corporate Income Tax | ${brief.taxes.corporateTax.homeRaw} *(${brief.taxes.corporateTax.homeSource.file} §5)* | ${brief.taxes.corporateTax.targetRaw} *(${brief.taxes.corporateTax.targetSource.file} §5)* | ${brief.taxes.corporateTax.deltaSummary} |`,
    `| Standard VAT / Sales Tax | ${brief.taxes.vat.homeRaw} *(${brief.taxes.vat.homeSource.file} §5)* | ${brief.taxes.vat.targetRaw} *(${brief.taxes.vat.targetSource.file} §5)* | ${brief.taxes.vat.deltaSummary} |`,
    `| Investment Agency | ${brief.taxes.investmentAgency.home.value} *(${brief.taxes.investmentAgency.home.source.file} §5)* | ${brief.taxes.investmentAgency.target.value} *(${brief.taxes.investmentAgency.target.source.file} §5)* | Register local entity / incentives |`,
    ``,
    `## 4. Language & Legal Operations`,
    `- **${home.countryName} official** *(${brief.languages.homeOfficial.source.file} §1)*: ${brief.languages.homeOfficial.value.join(', ')}`,
    `- **${target.countryName} official** *(${brief.languages.targetOfficial.source.file} §1)*: ${brief.languages.targetOfficial.value.join(', ')}`,
    `- **Assessment**: ${brief.languages.shiftSummary}. ${brief.languages.operationalImpact}`,
    ``,
    `## 5. Regional Blocs & Cross-Border Corridor`,
    `- **${home.countryName} blocs** *(${brief.blocs.homeBlocs.source.file} §1)*: ${brief.blocs.homeBlocs.value.join('; ')}`,
    `- **${target.countryName} blocs** *(${brief.blocs.targetBlocs.source.file} §1)*: ${brief.blocs.targetBlocs.value.join('; ')}`,
    `- **Corridor**: ${brief.blocs.corridorSummary}`,
    ...brief.blocs.implications.map((imp) => `- **${imp.title}**: ${imp.detail}`),
    ``,
    `## 6. "Verify First" Flags (Automated Dossier Audit)`,
    ...brief.verifyFlags.map((f) => {
      const statusEntry = verifiedFlags?.[f.id];
      const prefix = statusEntry?.verified ? '[VERIFIED] ' : '';
      const noteText = statusEntry?.note?.trim()
        ? ` **Counsel note**: ${statusEntry.note.trim()}`
        : '';
      return `- **${prefix}[${f.severity.toUpperCase()}] ${f.title}** *(${f.source.file} ${f.source.section}, line ${f.source.line})*: ${f.explanation} **Action**: ${f.recommendation}${noteText}`;
    }),
  );

  const bodyContent = lines.join('\n');
  const contentSha256 = sha256Hex(bodyContent);
  const verifiedCount = brief.verifyFlags.filter((f) => verifiedFlags?.[f.id]?.verified).length;
  const generatedUtc = new Date().toISOString();

  return [
    bodyContent,
    ``,
    `---`,
    `## 7. Artifact Integrity & Audit Stamp`,
    `- **Generated UTC**: \`${generatedUtc}\``,
    `- **Source Dossiers**: \`${home.fileName}\` → \`${target.fileName}\` (${sector})`,
    `- **Verify-First Counsel Sign-Offs**: ${verifiedCount}/${brief.verifyFlags.length} verified`,
    `- **Brief Content SHA-256**: \`${contentSha256}\``,
    ``,
    `> Tamper-evidence fingerprint covers Sections 1–6 above. Recompute SHA-256 over the markdown body prior to \`---\` to verify integrity.`,
  ].join('\n');
}
