import { jsPDF } from 'jspdf';

export type RgbTuple = [number, number, number];
export type PdfDocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

export const PDF_COLORS = {
  SLATE_900: [15, 23, 42] as RgbTuple,
  SLATE_700: [51, 65, 85] as RgbTuple,
  SLATE_500: [100, 116, 139] as RgbTuple,
  SLATE_200: [226, 232, 240] as RgbTuple,
  SLATE_50: [248, 250, 252] as RgbTuple,
  EMERALD_800: [6, 95, 70] as RgbTuple,
  EMERALD_600: [5, 150, 105] as RgbTuple,
  EMERALD_50: [236, 253, 245] as RgbTuple,
  AMBER_700: [180, 83, 9] as RgbTuple,
  AMBER_50: [255, 251, 235] as RgbTuple,
  RED_700: [185, 28, 28] as RgbTuple,
  RED_50: [254, 242, 242] as RgbTuple,
  WHITE: [255, 255, 255] as RgbTuple,
};

export function asciiSafe(text: string): string {
  return text
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/×/g, 'x')
    .replace(/·/g, ' | ')
    .replace(/§/g, 'Sec.')
    .replace(/–|—/g, '-')
    .replace(/−/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

export function drawSectionHeading(
  doc: jsPDF,
  title: string,
  y: number,
  margin: number,
): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.SLATE_900);
  doc.text(asciiSafe(title), margin, y);
  doc.setDrawColor(...PDF_COLORS.EMERALD_800);
  doc.setLineWidth(0.5);
  doc.line(margin, y + 2, margin + 26, y + 2);
  doc.setDrawColor(...PDF_COLORS.SLATE_200);
  doc.setLineWidth(0.2);
  doc.line(margin + 26, y + 2, 210 - margin, y + 2);
  return y + 7;
}

export function applyPdfFooters(
  doc: jsPDF,
  margin: number,
  briefSha256: string,
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageCount = doc.getNumberOfPages();

  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    doc.text(
      asciiSafe(
        `Planning reference only - verify with named authorities | SHA-256: ${briefSha256.slice(0, 16)}...`,
      ),
      margin,
      pageHeight - 7.5,
    );
    doc.text(`Page ${p} of ${pageCount}`, pageWidth - margin, pageHeight - 7.5, {
      align: 'right',
    });
  }

  return pageCount;
}
