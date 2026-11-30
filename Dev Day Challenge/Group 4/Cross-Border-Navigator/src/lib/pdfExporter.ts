import { jsPDF } from 'jspdf';
import { buildRequiredDocuments } from './founderPlaybook';
import { sha256Hex } from './integrity';
import {
  PdfRenderContext,
  renderPdfPage1,
  renderPdfPage2,
} from './pdfSummaryPages';
import { renderPdfPage3, renderPdfPage4 } from './pdfRiskAuditPages';
import { applyPdfFooters } from './pdfTheme';
import { buildRegulatoryTimeline, buildRiskAssessment } from './riskAndTimeline';
import { buildCorridorStrategy } from './strategyMap';
import { CountryDossier, LaunchBrief } from './types';

export interface PdfExportOptions {
  allDossiers?: CountryDossier[];
  aiSummary?: string | null;
  verifiedFlags?: Record<string, { verified: boolean; note: string }>;
  download?: boolean;
}

export function generateLaunchBriefPdf(
  brief: LaunchBrief,
  options: PdfExportOptions = {},
): { doc: jsPDF; fileName: string; pageCount: number } {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const timeline = buildRegulatoryTimeline(brief);
  const risk = buildRiskAssessment(brief);
  const strategy = buildCorridorStrategy(
    brief,
    options.allDossiers && options.allDossiers.length > 0
      ? options.allDossiers
      : [brief.home, brief.target],
    brief.sector,
  );
  const docsPack = buildRequiredDocuments(brief);

  const digestPayload = JSON.stringify({
    route: `${brief.home.id}->${brief.target.id}`,
    sector: brief.sector,
    regulators: brief.regulators.map((r) => [r.role, r.homeName, r.targetName]),
    taxes: [brief.taxes.corporateTax.targetRaw, brief.taxes.vat.targetRaw],
    flags: brief.verifyFlags.map((f) => [f.id, Boolean(options.verifiedFlags?.[f.id]?.verified)]),
    aiSummary: options.aiSummary ?? null,
  });
  const briefSha256 = sha256Hex(digestPayload);

  const ctx: PdfRenderContext = {
    doc,
    brief,
    margin,
    pageWidth,
    pageHeight,
    contentWidth,
    timeline,
    risk,
    strategy,
    docsPack,
    aiSummary: options.aiSummary,
    verifiedFlags: options.verifiedFlags,
    briefSha256,
  };

  renderPdfPage1(ctx);
  renderPdfPage2(ctx);
  renderPdfPage3(ctx);
  renderPdfPage4(ctx);

  const pageCount = applyPdfFooters(doc, margin, briefSha256);
  const slugSector = brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const fileName = `launch-brief-${brief.home.id}-to-${brief.target.id}-${slugSector}.pdf`;

  if (options.download !== false) {
    doc.save(fileName);
  }

  return { doc, fileName, pageCount };
}
