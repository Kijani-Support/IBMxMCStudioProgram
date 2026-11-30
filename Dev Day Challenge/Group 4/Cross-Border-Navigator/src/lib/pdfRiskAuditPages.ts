import autoTable from 'jspdf-autotable';
import { PdfRenderContext } from './pdfSummaryPages';
import { asciiSafe, drawSectionHeading, PDF_COLORS, PdfDocWithTable, RgbTuple } from './pdfTheme';
import { RiskQuadrant } from './riskAndTimeline';

export function renderPdfPage3(ctx: PdfRenderContext): void {
  const { doc, margin, contentWidth, risk } = ctx;

  doc.addPage();
  let y = 18;
  y = drawSectionHeading(
    doc,
    `06. 2x2 Risk Assessment Matrix - Risk Index ${risk.overallScore}/100 (${risk.riskTier})`,
    y,
    margin,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...PDF_COLORS.SLATE_700);
  doc.text(
    `Y-axis: Impact (High top -> Low bottom)  |  X-axis: Probability (Low left -> High right)  |  Critical High x High: ${risk.countsByQuadrant['high-impact-high-prob']}`,
    margin,
    y,
  );
  y += 5;

  const quadSpecs: Array<{
    id: RiskQuadrant;
    title: string;
    col: number;
    row: number;
    headerFill: RgbTuple;
    borderRgb: RgbTuple;
    titleRgb: RgbTuple;
  }> = [
    {
      id: 'high-impact-low-prob',
      title: 'High Impact | Low Probability',
      col: 0,
      row: 0,
      headerFill: PDF_COLORS.AMBER_50,
      borderRgb: [253, 230, 138],
      titleRgb: PDF_COLORS.AMBER_700,
    },
    {
      id: 'high-impact-high-prob',
      title: 'High Impact | High Probability (Critical)',
      col: 1,
      row: 0,
      headerFill: PDF_COLORS.RED_50,
      borderRgb: [254, 202, 202],
      titleRgb: PDF_COLORS.RED_700,
    },
    {
      id: 'low-impact-low-prob',
      title: 'Low Impact | Low Probability',
      col: 0,
      row: 1,
      headerFill: PDF_COLORS.EMERALD_50,
      borderRgb: [167, 243, 208],
      titleRgb: PDF_COLORS.EMERALD_800,
    },
    {
      id: 'low-impact-high-prob',
      title: 'Low Impact | High Probability',
      col: 1,
      row: 1,
      headerFill: PDF_COLORS.SLATE_50,
      borderRgb: PDF_COLORS.SLATE_200,
      titleRgb: PDF_COLORS.SLATE_700,
    },
  ];

  const qGap = 4;
  const qW = (contentWidth - qGap) / 2;
  const qH = 44;

  quadSpecs.forEach((q) => {
    const qx = margin + q.col * (qW + qGap);
    const qy = y + q.row * (qH + qGap);
    const qItems = risk.items.filter((it) => it.quadrant === q.id);

    doc.setFillColor(...PDF_COLORS.WHITE);
    doc.setDrawColor(...q.borderRgb);
    doc.setLineWidth(0.35);
    doc.roundedRect(qx, qy, qW, qH, 1.5, 1.5, 'FD');

    doc.setFillColor(...q.headerFill);
    doc.rect(qx, qy, qW, 7.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...q.titleRgb);
    doc.text(`${q.title} (${qItems.length})`, qx + 2.5, qy + 5);

    if (qItems.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.2);
      doc.setTextColor(...PDF_COLORS.SLATE_500);
      doc.text('No corridor risks in this quadrant.', qx + qW / 2, qy + 24, { align: 'center' });
    } else {
      let itemY = qy + 11.5;
      qItems.slice(0, 4).forEach((it) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...PDF_COLORS.SLATE_900);
        const lineText = asciiSafe(`[${it.category}] ${it.title}`);
        const truncated = doc.splitTextToSize(lineText, qW - 5)[0] || '';
        doc.text(truncated, qx + 2.5, itemY);

        doc.setFont('courier', 'normal');
        doc.setFontSize(6.2);
        doc.setTextColor(...PDF_COLORS.SLATE_500);
        doc.text(asciiSafe(`${it.source.file} L${it.source.line}`), qx + 2.5, itemY + 3.1);
        itemY += 7.4;
      });
      if (qItems.length > 4) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(...PDF_COLORS.SLATE_500);
        doc.text(`+ ${qItems.length - 4} more in Risk Register below`, qx + 2.5, qy + qH - 2.5);
      }
    }
  });

  y += qH * 2 + qGap + 8;
  y = drawSectionHeading(doc, '07. Route Risk Register & Mitigation Actions', y, margin);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 7.4,
      cellPadding: 2.2,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PDF_COLORS.SLATE_900,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold',
      fontSize: 7.4,
    },
    head: [['Category', 'Risk Factor', 'Level', 'Mitigation Action', 'Source']],
    body: risk.items.map((it) => [
      it.category,
      asciiSafe(it.title),
      it.quadrant === 'high-impact-high-prob'
        ? 'High x High'
        : it.impact === 'high'
          ? 'High x Low'
          : it.probability === 'high'
            ? 'Low x High'
            : 'Low x Low',
      asciiSafe(it.mitigation),
      asciiSafe(`${it.source.file} L${it.source.line}`),
    ]),
  });
}

export function renderPdfPage4(ctx: PdfRenderContext): void {
  const { doc, brief, margin, pageHeight, contentWidth, verifiedFlags, briefSha256 } = ctx;

  doc.addPage();
  let y = 18;
  y = drawSectionHeading(
    doc,
    `08. "Verify First" Dossier Audit & Counsel Sign-Offs (${brief.verifyFlags.length} flags)`,
    y,
    margin,
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 7.3,
      cellPadding: 2.2,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PDF_COLORS.RED_700,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold',
      fontSize: 7.3,
    },
    head: [['Severity', 'Discrepancy & Counsel Action', 'Status', 'Source']],
    body: brief.verifyFlags.slice(0, 18).map((f) => {
      const state = verifiedFlags?.[f.id];
      const statusText = state?.verified
        ? `Verified${state.note ? `: ${state.note}` : ''}`
        : 'Pending review';
      return [
        f.severity.toUpperCase(),
        asciiSafe(`${f.title}\nAction: ${f.recommendation}`),
        asciiSafe(statusText),
        asciiSafe(`${f.source.file} L${f.source.line}`),
      ];
    }),
  });

  const verifiedFlagCount = brief.verifyFlags.filter((f) => verifiedFlags?.[f.id]?.verified).length;
  const lastTableY = (doc as PdfDocWithTable).lastAutoTable?.finalY ?? y;
  if (lastTableY < pageHeight - 28) {
    doc.setFillColor(...PDF_COLORS.SLATE_50);
    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.roundedRect(margin, lastTableY + 6, contentWidth, 13, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...PDF_COLORS.SLATE_900);
    doc.text(
      `Artifact Integrity Stamp | Verify-First Sign-Offs: ${verifiedFlagCount}/${brief.verifyFlags.length}`,
      margin + 3,
      lastTableY + 11,
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...PDF_COLORS.SLATE_700);
    doc.text(`SHA-256: ${briefSha256}`, margin + 3, lastTableY + 16);
  }
}
