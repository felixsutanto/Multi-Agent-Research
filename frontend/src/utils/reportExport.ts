import { parseBlocks, tokenizeInline } from './markdown';

// jsPDF layout values, in millimeters and points.
const PAGE_MARGIN_MM = 20;
const LINE_HEIGHT_MM = 6;
const BLOCK_GAP_MM = 4;
const TITLE_FONT_SIZE = 20;
const BODY_FONT_SIZE = 11;
const HEADING_FONT_SIZES: Record<number, number> = { 1: 16, 2: 14, 3: 12 };
const DEFAULT_HEADING_FONT_SIZE = 12;

export function buildReportFileName(createdAt: string, extension: 'md' | 'pdf'): string {
  const dateStr = createdAt.slice(0, 10);
  return `research-report-${dateStr}.${extension}`;
}

export function downloadMarkdown(report: string, fileName: string): void {
  const blob = new Blob([report], { type: 'text/markdown' });
  downloadBlob(blob, fileName);
}

// jsPDF is loaded only when someone exports, to keep it out of the main bundle.
export async function downloadPdf(report: string, fileName: string, title: string): Promise<void> {
  const { jsPDF: JsPdf } = await import('jspdf');
  const pdf = new JsPdf({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageHeight = pdf.internal.pageSize.getHeight();
  const maxLineWidth = pdf.internal.pageSize.getWidth() - PAGE_MARGIN_MM * 2;
  let cursorY = PAGE_MARGIN_MM;

  function writeLines(text: string, fontSize: number, fontStyle: 'normal' | 'bold'): void {
    pdf.setFont('helvetica', fontStyle);
    pdf.setFontSize(fontSize);
    const lines: string[] = pdf.splitTextToSize(text, maxLineWidth);
    for (const line of lines) {
      if (cursorY > pageHeight - PAGE_MARGIN_MM) {
        pdf.addPage();
        cursorY = PAGE_MARGIN_MM;
      }
      pdf.text(line, PAGE_MARGIN_MM, cursorY);
      cursorY += LINE_HEIGHT_MM;
    }
    cursorY += BLOCK_GAP_MM;
  }

  writeLines(title, TITLE_FONT_SIZE, 'bold');
  for (const block of parseBlocks(report)) {
    switch (block.kind) {
      case 'heading':
        writeLines(block.text, HEADING_FONT_SIZES[block.level] ?? DEFAULT_HEADING_FONT_SIZE, 'bold');
        break;
      case 'paragraph':
        writeLines(toPlainText(block.text), BODY_FONT_SIZE, 'normal');
        break;
      case 'list':
        for (const item of block.items) {
          writeLines(`- ${toPlainText(item)}`, BODY_FONT_SIZE, 'normal');
        }
        break;
      default: {
        const exhaustiveCheck: never = block;
        throw new Error(`Unknown markdown block: ${JSON.stringify(exhaustiveCheck)}`);
      }
    }
  }

  pdf.save(fileName);
}

function toPlainText(text: string): string {
  return tokenizeInline(text)
    .map((token) => (token.kind === 'citation' ? `[${token.number}]` : token.text))
    .join('');
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const linkElement = document.createElement('a');
  linkElement.href = url;
  linkElement.download = fileName;
  linkElement.click();
  URL.revokeObjectURL(url);
}
