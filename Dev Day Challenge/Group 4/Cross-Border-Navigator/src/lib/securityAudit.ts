import { cleanAuthorityName } from './dossierAuditor';
import { LaunchBrief } from './types';

export interface SecurityAuditFinding {
  domain: string;
  test: string;
  risk: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Hardening';
  recommendation: string;
}

export function buildSecurityAuditFindings(brief: LaunchBrief): SecurityAuditFinding[] {
  const { target, sector } = brief;
  const dpName = cleanAuthorityName(target.dataProtection.name);

  return [
    {
      domain: '1. Secrets & Credential Handling',
      test: 'Scan repo for committed .env, API keys, DB credentials, or silent mock auto-fallback in prod',
      risk: 'Leaked keys or silent mock-mode fallthrough in production generates unauthenticated or invalid regulatory submissions.',
      severity: 'Critical',
      recommendation:
        'Keep secrets strictly server-side in a secrets manager, enforce fail-closed prod checks, and scan git history.',
    },
    {
      domain: '2. API Authorization & IDOR',
      test: `Check GET /reports/:id, customer/grower records, and POST /reports/generate for ownership enforcement`,
      risk: 'Sequential or guessable record IDs without tenancy/role checks allow cross-tenant PII & financial data reads (IDOR).',
      severity: 'Critical',
      recommendation:
        'Use non-enumerable UUIDs, enforce server-side ownership checks on every object read/write, and role-gate report generation.',
    },
    {
      domain: '3. Report & Audit Trail Integrity',
      test: `Verify generated ${sector} compliance/tax artifacts cannot be altered silently after creation`,
      risk: 'Unsigned PDF/CSV/Markdown filings undermine defensibility during central bank, revenue authority, or customs audits.',
      severity: 'Critical',
      recommendation:
        'Hash/sign every exported compliance artifact (SHA-256 digest) and record draft → submitted transitions in an append-only audit log.',
    },
    {
      domain: '4. Injection & Dossier Parsing Safety',
      test: 'Verify parameterized DB queries and sanitization of uploaded .md dossiers or untrusted text in exports',
      risk: 'String-concatenated SQL or unsanitized HTML/XML rendering creates SQLi/XSS vectors when ingesting external documents.',
      severity: 'High',
      recommendation:
        'Use parameterized queries everywhere, sanitize uploaded filenames (no ../ traversal), and escape rendered report fields.',
    },
    {
      domain: '5. Authentication, MFA & Rate Control',
      test: 'Verify MFA on operator/admin logins and rate limits on auth and AI/reporting endpoints',
      risk: 'Missing MFA or rate limiting exposes admin compliance consoles to credential stuffing and API quota exhaustion.',
      severity: 'High',
      recommendation:
        'Require MFA for operator accounts, enforce short-lived scoped tokens, and rate-limit write & LLM endpoints.',
    },
    {
      domain: `6. Data Protection (${dpName}) Readiness`,
      test: `Verify PII encryption at rest/in transit, access logging, and retention policies for ${target.countryName}`,
      risk: `Transferring ${brief.home.countryName} user/partner data into ${target.countryName} without ${dpName} registration or encryption violates local data law.`,
      severity: 'High',
      recommendation: `Confirm ${dpName} thresholds, encrypt PII at rest/transit, log PII reads, and document retention/breach SOPs.`,
    },
    {
      domain: '7. Dossier Grounding & Template Hygiene',
      test: `Audit ${brief.home.fileName} & ${target.fileName} for template bleeds (${brief.verifyFlags.filter((f) => f.severity === 'critical').length} critical flags found)`,
      risk: 'Blindly acting on unverified dossier entries (e.g., VAT % leaked into Fintech DP fees or wrong regional blocs) causes filing rejections.',
      severity: 'Medium',
      recommendation:
        'Resolve every flagged Verify-First item with the named national authority before legal commitment.',
    },
  ];
}

export function buildDynamicVulnerabilityMarkdown(brief: LaunchBrief): string {
  const { home, target, sector } = brief;
  const findings = buildSecurityAuditFindings(brief);

  const lines: string[] = [
    `# Cross-Border ${sector} (${home.countryName} → ${target.countryName}) — Vulnerability Test & Recommendations`,
    ``,
    `> Security & data-integrity assessment template grounded in \`${home.fileName}\` and \`${target.fileName}\`. Re-test against your deployed build before Go-Live.`,
    ``,
    `| Domain | Test | Observed Risk | Severity | Recommendation |`,
    `| --- | --- | --- | --- | --- |`,
    ...findings.map(
      (f) => `| ${f.domain} | ${f.test} | ${f.risk} | ${f.severity} | ${f.recommendation} |`,
    ),
    ``,
    `## Prioritised Remediation (${target.countryName} Launch)`,
    ...findings.map(
      (f, i) => `${i + 1}. **[${f.severity.toUpperCase()}] ${f.domain}**: ${f.recommendation}`,
    ),
  ];

  return lines.join('\n');
}
