import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RequiredDocumentItem } from './founderPlaybook';
import { asciiSafe, drawSectionHeading, PDF_COLORS, PdfDocWithTable, RgbTuple } from './pdfTheme';
import { RegulatoryTimelineResult, RiskAssessmentResult } from './riskAndTimeline';
import { CorridorStrategyData } from './strategyMap';
import { LaunchBrief } from './types';

export interface PdfRenderContext {
  doc: jsPDF;
  brief: LaunchBrief;
  margin: number;
  pageWidth: number;
  pageHeight: number;
  contentWidth: number;
  timeline: RegulatoryTimelineResult;
  risk: RiskAssessmentResult;
  strategy: CorridorStrategyData;
  docsPack: RequiredDocumentItem[];
  aiSummary?: string | null;
  verifiedFlags?: Record<string, { verified: boolean; note: string }>;
  briefSha256: string;
}

export function renderPdfPage1(ctx: PdfRenderContext): void {
  const { doc, brief, margin, pageWidth, pageHeight, contentWidth, risk, strategy, aiSummary } =
    ctx;

  doc.setFillColor(...PDF_COLORS.SLATE_900);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(...PDF_COLORS.EMERALD_800);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(167, 243, 208);
  doc.text('CROSS-BORDER LAUNCH NAVIGATOR  |  EXECUTIVE REGULATORY BRIEF', margin, 11);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...PDF_COLORS.WHITE);
  doc.text(
    asciiSafe(`${brief.home.countryName} -> ${brief.target.countryName} (${brief.sector})`),
    margin,
    20,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    asciiSafe(
      `Sources: ${brief.home.fileName} & ${brief.target.fileName}  |  Generated: ${new Date().toISOString().slice(0, 10)}  |  Verify figures with named authorities`,
    ),
    margin,
    28,
  );

  let y = 42;
  const cardGap = 3;
  const cardW = (contentWidth - cardGap * 3) / 4;
  const cardH = 22;

  const kpis = [
    {
      label: 'Corporate Income Tax',
      value: `${brief.taxes.corporateTax.homeRaw} -> ${brief.taxes.corporateTax.targetRaw}`,
      sub: brief.taxes.corporateTax.deltaSummary,
    },
    {
      label: 'Standard VAT',
      value: `${brief.taxes.vat.homeRaw} -> ${brief.taxes.vat.targetRaw}`,
      sub: brief.taxes.vat.deltaSummary,
    },
    {
      label: 'Entry Ease & Risk',
      value: `${strategy.easeScore}/100 Ease`,
      sub: `Risk Index ${risk.overallScore}/100 (${risk.riskTier})`,
    },
    {
      label: 'Verify-First Audit',
      value: `${brief.verifyFlags.length} Flags`,
      sub: `${brief.verifyFlags.filter((f) => f.severity === 'critical').length} critical contradictions`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(...PDF_COLORS.SLATE_50);
    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    doc.text(asciiSafe(kpi.label), x + 3, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...PDF_COLORS.SLATE_900);
    doc.text(asciiSafe(kpi.value), x + 3, y + 12, { maxWidth: cardW - 6 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...PDF_COLORS.SLATE_700);
    const subLines = doc.splitTextToSize(asciiSafe(kpi.sub), cardW - 6);
    doc.text(subLines.slice(0, 2), x + 3, y + 16.5);
  });

  y += cardH + 8;
  y = drawSectionHeading(doc, '01. Regulators & Authorities (Home vs. Target)', y, margin);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PDF_COLORS.SLATE_900,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold',
      fontSize: 8,
    },
    head: [
      [
        'Authority Role',
        `${brief.home.countryName} (Home)`,
        `${brief.target.countryName} (Target)`,
        'Dossier Citations',
      ],
    ],
    body: brief.regulators.map((r) => [
      asciiSafe(r.role),
      asciiSafe(r.homeName),
      asciiSafe(r.targetName),
      asciiSafe(`${r.homeSource.file} L${r.homeSource.line}\n${r.targetSource.file} L${r.targetSource.line}`),
    ]),
  });

  y = ((doc as PdfDocWithTable).lastAutoTable?.finalY ?? y) + 8;
  y = drawSectionHeading(doc, '02. Tax Deltas, Language Shift & Shared Regional Blocs', y, margin);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PDF_COLORS.EMERALD_800,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold',
      fontSize: 8,
    },
    head: [['Dimension', 'Comparison & Operational Impact', 'Source']],
    body: [
      [
        'Corporate Tax (CIT)',
        asciiSafe(
          `${brief.taxes.corporateTax.homeRaw} vs. ${brief.taxes.corporateTax.targetRaw} (${brief.taxes.corporateTax.deltaSummary})`,
        ),
        asciiSafe(
          `${brief.taxes.corporateTax.homeSource.file} L${brief.taxes.corporateTax.homeSource.line} / ${brief.taxes.corporateTax.targetSource.file} L${brief.taxes.corporateTax.targetSource.line}`,
        ),
      ],
      [
        'Standard VAT',
        asciiSafe(
          `${brief.taxes.vat.homeRaw} vs. ${brief.taxes.vat.targetRaw} (${brief.taxes.vat.deltaSummary})`,
        ),
        asciiSafe(
          `${brief.taxes.vat.homeSource.file} L${brief.taxes.vat.homeSource.line} / ${brief.taxes.vat.targetSource.file} L${brief.taxes.vat.targetSource.line}`,
        ),
      ],
      [
        'Investment Agency',
        asciiSafe(`${brief.taxes.investmentAgency.home.value} -> ${brief.taxes.investmentAgency.target.value}`),
        asciiSafe(
          `${brief.taxes.investmentAgency.target.source.file} L${brief.taxes.investmentAgency.target.source.line}`,
        ),
      ],
      [
        'Language Shift',
        asciiSafe(`${brief.languages.shiftSummary} - ${brief.languages.operationalImpact}`),
        asciiSafe(
          `${brief.languages.targetOfficial.source.file} L${brief.languages.targetOfficial.source.line}`,
        ),
      ],
      [
        'Regional Blocs',
        asciiSafe(
          `${brief.blocs.corridorSummary}${brief.blocs.implications[0]?.detail ? ` - ${brief.blocs.implications[0].detail}` : ''}`,
        ),
        asciiSafe(
          `${brief.blocs.targetBlocs.source.file} L${brief.blocs.targetBlocs.source.line}`,
        ),
      ],
    ],
  });

  if (aiSummary && aiSummary.trim()) {
    y = ((doc as PdfDocWithTable).lastAutoTable?.finalY ?? y) + 8;
    if (y < pageHeight - 48) {
      y = drawSectionHeading(doc, '03. Executive Plain-Language Summary', y, margin);
      doc.setFillColor(...PDF_COLORS.EMERALD_50);
      doc.setDrawColor(167, 243, 208);
      const summaryLines = doc.splitTextToSize(asciiSafe(aiSummary.trim()), contentWidth - 8);
      const boxH = Math.min(pageHeight - y - 16, summaryLines.length * 3.9 + 7);
      doc.roundedRect(margin, y, contentWidth, boxH, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...PDF_COLORS.SLATE_900);
      doc.text(summaryLines.slice(0, Math.floor((boxH - 5) / 3.9)), margin + 4, y + 5.5);
    }
  }
}

export function renderPdfPage2(ctx: PdfRenderContext): void {
  const { doc, brief, margin, contentWidth, timeline, docsPack } = ctx;

  doc.addPage();
  let y = 18;
  y = drawSectionHeading(
    doc,
    `04. Regulatory Timeline Visualizer - ${brief.target.countryName} (${brief.sector})`,
    y,
    margin,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.SLATE_700);
  doc.text(asciiSafe(timeline.criticalPathLabel), margin, y);
  y += 5;

  const catColors: Record<string, RgbTuple> = {
    'Entity & Legal': [30, 41, 59],
    'Central Bank & Tax': [6, 95, 70],
    'Data Protection': [180, 83, 9],
    'Sector & Border': [5, 150, 105],
  };

  let legendX = margin;
  Object.entries(catColors).forEach(([cat, rgb]) => {
    doc.setFillColor(...rgb);
    doc.rect(legendX, y - 2.4, 3, 3, 'F');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.SLATE_700);
    doc.text(cat, legendX + 4.5, y);
    legendX += 38;
  });
  y += 5;

  const labelColW = 66;
  const chartColW = contentWidth - labelColW;
  const rowH = 9.5;
  const headerH = 7;
  const visibleMilestones = timeline.milestones.slice(0, 10);
  const ganttTotalH = headerH + visibleMilestones.length * rowH;

  doc.setDrawColor(...PDF_COLORS.SLATE_200);
  doc.setLineWidth(0.3);
  doc.setFillColor(...PDF_COLORS.SLATE_50);
  doc.rect(margin, y, contentWidth, headerH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.SLATE_700);
  doc.text('Compliance Workstream', margin + 2.5, y + 4.7);

  const weekW = chartColW / timeline.totalWeeks;
  for (let w = 1; w <= timeline.totalWeeks; w += 1) {
    const wx = margin + labelColW + (w - 1) * weekW;
    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.line(wx, y, wx, y + ganttTotalH);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    doc.text(`W${w}`, wx + weekW / 2, y + 4.7, { align: 'center' });
  }
  doc.rect(margin, y, contentWidth, ganttTotalH, 'S');

  visibleMilestones.forEach((m, idx) => {
    const ry = y + headerH + idx * rowH;
    if (idx > 0) {
      doc.setDrawColor(...PDF_COLORS.SLATE_200);
      doc.line(margin, ry, margin + contentWidth, ry);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.setTextColor(...PDF_COLORS.SLATE_900);
    const titleStr = doc.splitTextToSize(asciiSafe(m.title), labelColW - 4)[0] || '';
    doc.text(titleStr, margin + 2.5, ry + 4.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    const authStr = doc.splitTextToSize(asciiSafe(m.authority), labelColW - 4)[0] || '';
    doc.text(authStr, margin + 2.5, ry + 7.6);

    const barX = margin + labelColW + (m.startWeek - 1) * weekW + 1;
    const barW = Math.max(8, m.durationWeeks * weekW - 2);
    const rgb = catColors[m.category] || PDF_COLORS.EMERALD_800;
    doc.setFillColor(...rgb);
    doc.roundedRect(barX, ry + 2, barW, 5.5, 1, 1, 'F');

    doc.setFont('courier', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.WHITE);
    doc.text(`W${m.startWeek}-W${m.endWeek} (${m.durationWeeks}w)`, barX + 2, ry + 5.7, {
      maxWidth: barW - 3,
    });
  });

  y += ganttTotalH + 9;
  y = drawSectionHeading(
    doc,
    `05. Sector Compliance (§4) & Priority Documents Pack (${docsPack.length} items)`,
    y,
    margin,
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PDF_COLORS.SLATE_900,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    head: [['Category', 'Required Filing / Document', 'Authority', 'Source']],
    body: docsPack.slice(0, 9).map((d) => [
      asciiSafe(d.category),
      asciiSafe(d.title),
      asciiSafe(d.issuingAuthority),
      asciiSafe(`${d.source.file} L${d.source.line}`),
    ]),
  });
}
