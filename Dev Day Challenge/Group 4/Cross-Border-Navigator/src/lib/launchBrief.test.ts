import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseDossierMarkdown } from './dossierParser';
import { buildLaunchBrief, exportBriefToMarkdown } from './launchBrief';
import {
  buildDynamicChecklistMarkdown,
  buildDynamicVulnerabilityMarkdown,
  buildRequiredDocuments,
  buildSecurityAuditFindings,
} from './founderPlaybook';
import {
  BENCHMARK_CORRIDORS,
  buildLaunchRoadmap,
  calculateTaxImpact,
  screenTargetMarkets,
} from './marketComparison';
import {
  buildComplianceGapHeatmap,
  buildRegulatoryTimeline,
  buildRiskAssessment,
} from './riskAndTimeline';
import { AFRICA_ISO_NUMERIC_BY_ID, buildCorridorStrategy } from './strategyMap';
import { generateLaunchBriefPdf } from './pdfExporter';
import {
  buildDefaultStakeholders,
  createCustomStakeholder,
  exportStakeholdersToCsv,
  mergeStakeholdersWithDefaults,
} from './stakeholderMatrix';
import { buildComplianceCalendar, generateComplianceIcs } from './complianceCalendar';
import { describeSyncStatus, getConnectivityGuardState } from './syncAndConnectivity';
import { escapeCsvCell, sha256Hex } from './integrity';
import {
  checkSlidingWindowRateLimit,
  sanitizeBriefContext,
  sanitizeChatMessages,
} from './apiSecurity';

const dossierDir = path.resolve(process.cwd(), 'africa-regulatory');
const tanzaniaRaw = fs.readFileSync(path.join(dossierDir, 'tanzania.md'), 'utf-8');
const zambiaRaw = fs.readFileSync(path.join(dossierDir, 'zambia.md'), 'utf-8');
const egyptRaw = fs.readFileSync(path.join(dossierDir, 'egypt.md'), 'utf-8');

test('parses Tanzania and Zambia dossiers directly from markdown with source citations', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');

  assert.equal(tz.countryName, 'Tanzania');
  assert.equal(tz.overview.capital.value, 'Dodoma');
  assert.equal(tz.overview.capital.source.file, 'tanzania.md');
  assert.deepEqual(tz.overview.regionalBlocs.value, ['African Union', 'EAC', 'SADC']);
  assert.deepEqual(tz.overview.officialLanguages.value, ['Swahili', 'English']);
  assert.equal(tz.centralBank.name, 'Bank of Tanzania');
  assert.equal(tz.tax.corporateTaxRate, 30);
  assert.equal(tz.tax.vatRate, 18);

  assert.equal(zm.countryName, 'Zambia');
  assert.equal(zm.overview.capital.value, 'Lusaka');
  assert.deepEqual(zm.overview.regionalBlocs.value, ['African Union', 'SADC', 'COMESA']);
  assert.deepEqual(zm.overview.officialLanguages.value, ['English']);
  assert.equal(zm.centralBank.name, 'Bank of Zambia');
  assert.equal(zm.tax.corporateTaxRate, 30);
  assert.equal(zm.tax.vatRate, 16);
  assert.equal(zm.tax.corporateTaxNote, '35% mining');
});

test('parses all country .md dossiers currently inside africa-regulatory/ cleanly', () => {
  const files = fs
    .readdirSync(dossierDir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md');

  assert.ok(files.length >= 10, `Expected >= 10 dossiers in africa-regulatory/, found ${files.length}`);

  for (const file of files) {
    const raw = fs.readFileSync(path.join(dossierDir, file), 'utf-8');
    const parsed = parseDossierMarkdown(raw, file);
    assert.ok(parsed.countryName.length > 0, `${file} missing countryName`);
    assert.notEqual(parsed.overview.capital.value, 'Not specified', `${file} missing capital`);
    assert.notEqual(parsed.centralBank.name, 'Not specified', `${file} missing central bank`);
    assert.ok(parsed.overview.regionalBlocs.value.length > 0, `${file} missing regional blocs`);
  }
});

test('parses egypt.md bolded fields & blockquote citation key cleanly', () => {
  const eg = parseDossierMarkdown(egyptRaw, 'egypt.md');
  assert.equal(eg.countryName, 'Egypt');
  assert.equal(eg.centralBank.name, 'Central Bank of Egypt');
  assert.equal(eg.tax.corporateTaxRate, 22.5);
  assert.equal(eg.tax.vatRate, 14);
  assert.match(eg.citationKey?.value || '', /Country dossier: Egypt/);
});

test('builds complete Group 4 Agritech brief (Tanzania -> Zambia) with deltas and blocs', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const brief = buildLaunchBrief(tz, zm, 'Agritech');

  assert.equal(brief.taxes.vat.deltaPp, -2);
  assert.equal(brief.taxes.corporateTax.deltaPp, 0);
  assert.equal(brief.languages.differs, true);
  assert.deepEqual(brief.languages.sharedOfficial, ['English']);
  assert.deepEqual(brief.languages.droppedOfficial, ['Swahili']);
  assert.deepEqual(brief.blocs.sharedBlocs, ['African Union', 'SADC']);
  assert.deepEqual(brief.blocs.homeOnlyBlocs, ['EAC']);
  assert.deepEqual(brief.blocs.targetOnlyBlocs, ['COMESA']);
  assert.equal(brief.compliance.targetSteps.length, 3);
  assert.match(brief.compliance.targetSteps[0], /Ministry of Agriculture/i);
});

test('verify-first auditor catches real template mistakes across both dossiers', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const brief = buildLaunchBrief(tz, zm, 'Agritech');

  const ids = brief.verifyFlags.map((f) => f.id);
  assert.ok(ids.includes('zambia-bloc-mismatch'), 'Should catch Zambia WAEMU/ECOWAS/EAC mismatch');
  assert.ok(ids.includes('tanzania-bloc-mismatch'), 'Should catch Tanzania WAEMU/ECOWAS mismatch');
  assert.ok(ids.includes('tanzania-fintech-pct-bleed'), 'Should catch Tanzania 18% VAT bleed in Fintech');
  assert.ok(ids.includes('zambia-fintech-pct-bleed'), 'Should catch Zambia 16% VAT bleed in Fintech');
  assert.ok(ids.includes('tanzania-fintech-wrong-regulator'), 'Should catch PDPC listed for payments licensing');
  assert.ok(ids.includes('zambia-fintech-wrong-regulator'), 'Should catch ZICTA listed for payments licensing');
  assert.ok(ids.includes('tanzania-energy-cit-bleed'), 'Should catch 30% CIT bleed in Energy');
  assert.ok(ids.includes('zambia-Agritech-unnamed-agency'), 'Should catch unnamed Agritech statutory agency');
});

test('generates required documents pack, checklist markdown, and security audit for any route', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const brief = buildLaunchBrief(tz, zm, 'Agritech');

  const docs = buildRequiredDocuments(brief);
  assert.ok(docs.some((d) => /Phytosanitary/i.test(d.title)));
  assert.ok(docs.some((d) => /SADC Certificate of Origin/i.test(d.title)));
  assert.ok(docs.some((d) => /Swahili/i.test(d.title)));

  const checklistMd = buildDynamicChecklistMarkdown(brief);
  assert.match(checklistMd, /Tanzania → Zambia — Launch Checklist & Guidelines/);
  assert.match(checklistMd, /16%/);

  const vulnMd = buildDynamicVulnerabilityMarkdown(brief);
  assert.match(vulnMd, /Vulnerability Test & Recommendations/);
  const findings = buildSecurityAuditFindings(brief);
  assert.ok(findings.length >= 6);
});

test('parses arbitrary non-hardcoded dossier with tab-separated tables', () => {
  const customMd = `Kenya — Regulatory, Compliance and Tax Dossier
Author: Modus Chora Studio · Status: planning reference, verify before acting · Updated: 2026-07-31

1. Overview
Field\tValue
Capital\tNairobi
Currency\tKenyan Shilling (KES)
Regional blocs\tAfrican Union; EAC; COMESA
Official languages\tSwahili, English
Dominant spoken languages\tSwahili, English

2. Central bank and financial regulation
Central bank: Central Bank of Kenya.

Data protection: ODPC (verify).

3. Energy sector
Regulator / authority: EPRA.

4. Sector compliance steps
Sector\tPrimary compliance steps
Agritech\tKEPHIS phytosanitary permit; land lease clearance; customs declaration.

5. Tax planning
Item\tValue
Standard corporate income tax\t30%
Standard VAT / sales tax\t16%
Investment promotion agency: KenInvest. Incentives: EPZ.
Tax-planning considerations: Verify rules.`;

  const ke = parseDossierMarkdown(customMd, 'kenya.md');
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const brief = buildLaunchBrief(ke, tz, 'Agritech');

  assert.equal(ke.countryName, 'Kenya');
  assert.equal(brief.taxes.vat.deltaPp, 2);
  const firstFlagId = brief.verifyFlags[0]?.id;
  const md = exportBriefToMarkdown(
    brief,
    null,
    firstFlagId ? { [firstFlagId]: { verified: true, note: 'Confirmed with counsel' } } : undefined,
  );
  assert.match(md, /kenya\.md/);
  assert.match(md, /tanzania\.md/);
  if (firstFlagId) {
    assert.match(md, /\[VERIFIED\]/);
    assert.match(md, /Confirmed with counsel/);
  }
});

test('screens all 54 markets, simulates tax/WHT impact, and builds 3-phase launch roadmap', () => {
  const files = fs
    .readdirSync(dossierDir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md');
  const allDossiers = files.map((f) =>
    parseDossierMarkdown(fs.readFileSync(path.join(dossierDir, f), 'utf-8'), f),
  );
  const byId = new Map(allDossiers.map((d) => [d.id, d]));

  for (const corridor of BENCHMARK_CORRIDORS) {
    assert.ok(byId.has(corridor.homeId), `Missing home ${corridor.homeId}`);
    assert.ok(byId.has(corridor.targetId), `Missing target ${corridor.targetId}`);
  }

  const tz = byId.get('tanzania')!;
  const zm = byId.get('zambia')!;
  const screened = screenTargetMarkets(tz, allDossiers, 'Agritech');
  assert.equal(screened.length, allDossiers.length - 1);

  const zambiaRow = screened.find((r) => r.dossier.id === 'zambia');
  assert.ok(zambiaRow, 'Zambia should appear in screened markets');
  assert.deepEqual(zambiaRow.sharedSubBlocs, ['SADC']);
  assert.equal(zambiaRow.vatDeltaPp, -2);

  const brief = buildLaunchBrief(tz, zm, 'Agritech');
  const impact = calculateTaxImpact(brief, {
    annualRevenueUsd: 500000,
    profitMarginPct: 20,
    repatriateSharePct: 50,
    whtRatePct: 10,
  });
  // Pre-tax profit = $100,000, CIT = 30% ($30,000), After-CIT = $70,000, WHT 10% on 50% ($35,000) = $3,500
  assert.equal(impact.home.corporateTaxUsd, 30000);
  assert.equal(impact.target.corporateTaxUsd, 30000);
  assert.equal(impact.target.withholdingTaxUsd, 3500);
  assert.equal(impact.target.netRetainedUsd, 66500);
  assert.equal(impact.vatCashflowDeltaUsd, -10000);

  const roadmap = buildLaunchRoadmap(brief);
  assert.equal(roadmap.length, 3);
  assert.match(roadmap[0].tasks.join(' '), /Zambia/i);
});

test('calculates regulatory timeline lead times and 2x2 risk matrix from parsed dossiers', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const agroBrief = buildLaunchBrief(tz, zm, 'Agritech');
  const finBrief = buildLaunchBrief(tz, zm, 'Fintech');

  const agroTimeline = buildRegulatoryTimeline(agroBrief);
  const finTimeline = buildRegulatoryTimeline(finBrief);

  assert.ok(agroTimeline.totalWeeks >= 7);
  assert.ok(agroTimeline.milestones.some((m) => m.category === 'Data Protection'));
  assert.ok(agroTimeline.milestones.some((m) => m.category === 'Sector & Border'));

  // Fintech central bank licensing takes longer than Agritech FX review
  const agroCb = agroTimeline.milestones.find((m) => m.id === 'tl-central-bank')!;
  const finCb = finTimeline.milestones.find((m) => m.id === 'tl-central-bank')!;
  assert.ok(finCb.durationWeeks > agroCb.durationWeeks);

  const risk = buildRiskAssessment(agroBrief);
  assert.ok(risk.items.length >= 6);
  assert.ok(risk.countsByCategory.Regulatory >= 2);
  assert.ok(risk.countsByCategory.Tax >= 2);
  assert.ok(risk.countsByCategory.Operational >= 2);
  assert.ok(risk.countsByQuadrant['high-impact-high-prob'] >= 1);
  assert.ok(risk.overallScore >= 40 && risk.overallScore <= 100);
});

test('computes D3 expansion strategy map ease-of-entry across all 54 dossiers and generates multi-page PDF', () => {
  const files = fs
    .readdirSync(dossierDir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md');
  const allDossiers = files.map((f) =>
    parseDossierMarkdown(fs.readFileSync(path.join(dossierDir, f), 'utf-8'), f),
  );

  for (const d of allDossiers) {
    assert.ok(
      AFRICA_ISO_NUMERIC_BY_ID[d.id],
      `Missing ISO numeric mapping for African dossier "${d.id}"`,
    );
  }

  const byId = new Map(allDossiers.map((d) => [d.id, d]));
  const tz = byId.get('tanzania')!;
  const zm = byId.get('zambia')!;
  const brief = buildLaunchBrief(tz, zm, 'Agritech');

  const strategy = buildCorridorStrategy(brief, allDossiers, 'Agritech');
  assert.ok(strategy.easeScore >= 30 && strategy.easeScore <= 100);
  assert.equal(strategy.commonalities.length, 5);
  assert.deepEqual(strategy.corridorSharedSubBlocs, ['SADC']);
  assert.ok(strategy.fellowBlocMarkets.some((m) => m.dossier.id === 'south-africa'));

  const pdfResult = generateLaunchBriefPdf(brief, {
    allDossiers,
    aiSummary: 'Summary grounded in tanzania.md §5 and zambia.md §2.',
    download: false,
  });
  assert.equal(pdfResult.pageCount, 4);
  assert.match(pdfResult.fileName, /^launch-brief-tanzania-to-zambia-agritech\.pdf$/);
  const pdfOutput = pdfResult.doc.output();
  assert.ok(pdfOutput.startsWith('%PDF-'));
});

test('builds compliance gap heatmap ranking difficulty vs time-to-completion bottlenecks', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const agroBrief = buildLaunchBrief(tz, zm, 'Agritech');
  const finBrief = buildLaunchBrief(tz, zm, 'Fintech');

  const agroHeatmap = buildComplianceGapHeatmap(agroBrief);
  const finHeatmap = buildComplianceGapHeatmap(finBrief);

  assert.ok(agroHeatmap.items.length >= 6);
  assert.ok(agroHeatmap.criticalBottleneckCount >= 1);
  assert.equal(agroHeatmap.items[0].priorityRank, 1);
  assert.ok(
    agroHeatmap.items[0].timelineRiskScore >= agroHeatmap.items[agroHeatmap.items.length - 1].timelineRiskScore,
  );

  // Sum of matrixCounts must match total items
  let totalCounted = 0;
  for (const diff of ['High', 'Moderate', 'Low'] as const) {
    for (const bucket of ['fast', 'medium', 'extended'] as const) {
      totalCounted += agroHeatmap.matrixCounts[diff][bucket];
    }
  }
  assert.equal(totalCounted, agroHeatmap.items.length);

  // Fintech central bank licensing should land in High Difficulty + Extended (5+ weeks)
  const finCbGap = finHeatmap.items.find((i) => i.id === 'gap-tl-central-bank');
  assert.ok(finCbGap);
  assert.equal(finCbGap.difficulty, 'High');
  assert.equal(finCbGap.durationBucket, 'extended');
  assert.equal(finCbGap.bottleneckLevel, 'Critical Bottleneck');
  assert.equal(finCbGap.source.file, 'zambia.md');
});

test('builds stakeholder matrix defaults, preserves custom contacts, and generates compliance calendar .ics', () => {
  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const brief = buildLaunchBrief(tz, zm, 'Fintech');

  const defaults = buildDefaultStakeholders(brief);
  assert.ok(defaults.some((s) => /Bank of Zambia/i.test(s.agencyName)));
  assert.ok(defaults.some((s) => /Zambia Development Agency/i.test(s.agencyName)));

  const custom = createCustomStakeholder({
    agencyName: 'Lusaka FinTech Counsel',
    jurisdiction: 'Target',
    roleMandate: 'Local license filing',
    contactName: 'Mwamba Phiri',
    contactDetails: 'counsel@example.zm',
    status: 'meeting-scheduled',
    notes: 'Intro call booked',
  });
  const merged = mergeStakeholdersWithDefaults(defaults, [
    { ...defaults[0], status: 'pending-response', contactName: 'ZDA Desk' },
    custom,
  ]);
  assert.equal(merged[0].status, 'pending-response');
  assert.equal(merged[0].contactName, 'ZDA Desk');
  assert.ok(merged.some((s) => s.agencyName === 'Lusaka FinTech Counsel'));

  const events = buildComplianceCalendar(brief, new Date(Date.UTC(2026, 10, 29)));
  assert.ok(events.length >= 6);
  assert.ok(events.some((e) => e.cadence === 'Quarterly' && /Bank of Zambia/i.test(e.authority)));
  assert.ok(events.some((e) => e.cadence === 'Annual' && /ZICTA/i.test(e.authority)));

  const ics = generateComplianceIcs(brief, events, new Date(Date.UTC(2026, 10, 29)));
  assert.match(ics, /^BEGIN:VCALENDAR/);
  assert.match(ics, /CALSCALE:GREGORIAN/);
  assert.match(ics, /METHOD:PUBLISH/);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /STATUS:CONFIRMED/);
  assert.match(ics, /TRANSP:TRANSPARENT/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /Zambia/);
  assert.match(ics, /END:VCALENDAR\r?\n?$/);

  const encoder = new TextEncoder();
  for (const line of ics.split('\r\n')) {
    assert.ok(
      encoder.encode(line).length <= 75,
      `ICS line exceeded 75 octets (${encoder.encode(line).length}): ${line}`,
    );
  }

  const singleIcs = generateComplianceIcs(brief, [events[0]], new Date(Date.UTC(2026, 10, 29)));
  assert.equal((singleIcs.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.equal((singleIcs.match(/END:VEVENT/g) || []).length, 1);
});

test('formats IndexedDB sync status states and offline connectivity guard unavailable features', () => {
  const synced = describeSyncStatus({
    lastServerSyncAt: '2026-11-30T10:15:00.000Z',
    lastCachedAt: '2026-11-30T10:15:00.000Z',
    syncOrigin: 'server',
    isOnline: true,
    isSyncing: false,
    syncError: null,
  });
  assert.equal(synced.state, 'synced');
  assert.match(synced.headline, /synchronized with server/i);
  assert.match(synced.detail, /Last server sync:/i);

  const syncing = describeSyncStatus({
    lastServerSyncAt: '2026-11-30T10:15:00.000Z',
    lastCachedAt: '2026-11-30T10:15:00.000Z',
    syncOrigin: 'server',
    isOnline: true,
    isSyncing: true,
    syncError: null,
  });
  assert.equal(syncing.state, 'syncing');

  const offlineStatus = describeSyncStatus({
    lastServerSyncAt: '2026-11-30T10:15:00.000Z',
    lastCachedAt: '2026-11-30T10:15:00.000Z',
    syncOrigin: 'server',
    isOnline: false,
    isSyncing: false,
    syncError: null,
  });
  assert.equal(offlineStatus.state, 'offline');
  assert.match(offlineStatus.headline, /IndexedDB/i);

  const offlineGuard = getConnectivityGuardState(false);
  assert.equal(offlineGuard.isOffline, true);
  assert.ok(offlineGuard.unavailableFeatures.some((f) => /AI Generation/i.test(f.label)));
  assert.ok(offlineGuard.unavailableFeatures.some((f) => /External API Syncing/i.test(f.label)));
  assert.ok(offlineGuard.availableFeatures.some((f) => /IndexedDB/i.test(f)));

  const onlineGuard = getConnectivityGuardState(true);
  assert.equal(onlineGuard.isOffline, false);
  assert.equal(onlineGuard.unavailableFeatures.length, 0);
});

test('computes deterministic SHA-256 integrity stamps, neutralizes CSV formulas, and enforces API security bounds', () => {
  // Standard NIST SHA-256 vector for "abc"
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );

  const tz = parseDossierMarkdown(tanzaniaRaw, 'tanzania.md');
  const zm = parseDossierMarkdown(zambiaRaw, 'zambia.md');
  const brief = buildLaunchBrief(tz, zm, 'Agritech');
  const md = exportBriefToMarkdown(brief, 'Summary');
  assert.match(md, /## 7\. Artifact Integrity & Audit Stamp/);
  assert.match(md, /\*\*Brief Content SHA-256\*\*: `[0-9a-f]{64}`/);

  // CSV formula-injection neutralization
  assert.equal(escapeCsvCell('=HYPERLINK("http://evil")'), `"'=HYPERLINK(""http://evil"")"`);
  assert.equal(escapeCsvCell('+260971000000'), `"' +260971000000"`.replace("' +", "'+"));

  const contacts = buildDefaultStakeholders(brief);
  contacts[0].notes = '=1+1';
  const csv = exportStakeholdersToCsv(brief, contacts);
  assert.match(csv, /^Corridor,Sector,Jurisdiction,/);
  assert.match(csv, /"'=1\+1"/);

  // API sanitization and rate limiting
  const cleanedMsgs = sanitizeChatMessages([
    { role: 'user', text: 'Hello\u0000\u0007 world' },
    { role: 'model', text: '   ' },
  ]);
  assert.equal(cleanedMsgs.length, 1);
  assert.equal(cleanedMsgs[0].text, 'Hello world');

  const safeCtx = sanitizeBriefContext({ note: 'line1\u0001line2' });
  assert.doesNotMatch(safeCtx, /\u0001/);

  const testKey = `test-unit-rl-${Date.now()}`;
  const r1 = checkSlidingWindowRateLimit(testKey, { maxRequests: 2, windowMs: 60_000, nowMs: 1000 });
  const r2 = checkSlidingWindowRateLimit(testKey, { maxRequests: 2, windowMs: 60_000, nowMs: 2000 });
  const r3 = checkSlidingWindowRateLimit(testKey, { maxRequests: 2, windowMs: 60_000, nowMs: 3000 });
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 1);
});



