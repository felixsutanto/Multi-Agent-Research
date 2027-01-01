import { useState, type ReactNode } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { toast } from 'sonner';
import { ApprovalStatus } from '@/components/shared/ApprovalStatus';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import type { ResearchResult } from '@/types/research';
import { splitReportIntoSections } from '@/utils/markdown';
import { buildReportFileName, downloadMarkdown, downloadPdf } from '@/utils/reportExport';
import { calculateReadingMinutes, countWords } from '@/utils/text';
import { CitationList } from './CitationList';
import { QualityScores } from './QualityScores';
import { ReportSection } from './ReportSection';

interface ResearchReportProps {
  result: ResearchResult;
}

const COPIED_FEEDBACK_MS = 2000;

export function ResearchReport({ result }: ResearchReportProps): ReactNode {
  const { t, locale } = useLanguage();
  const { report, citations, createdAt } = result;
  const sections = splitReportIntoSections(report);
  const [isCopied, setIsCopied] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  async function handleCopyReport(): Promise<void> {
    try {
      await navigator.clipboard.writeText(report);
      setIsCopied(true);
      toast.success(t.research.report.copySuccess);
      setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
    } catch {
      toast.error(t.research.report.copyFailed);
    }
  }

  function handleDownloadMarkdown(): void {
    downloadMarkdown(report, buildReportFileName(createdAt, 'md'));
  }

  async function handleDownloadPdf(): Promise<void> {
    setIsExportingPdf(true);
    try {
      await downloadPdf(report, buildReportFileName(createdAt, 'pdf'), result.query);
    } catch {
      toast.error(t.research.report.exportFailed);
    } finally {
      setIsExportingPdf(false);
    }
  }

  const createdText = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
    Date.parse(createdAt),
  );

  return (
    <article aria-labelledby="report-title">
      <header className="border-b border-line pb-6">
        <h2
          id="report-title"
          className="max-w-[34ch] font-serif text-2xl font-semibold tracking-[-0.01em] text-ink sm:text-3xl"
        >
          {result.query}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-muted">
          <ApprovalStatus
            isApproved={result.isApproved}
            approvedLabel={t.research.report.approved}
            notApprovedLabel={t.research.report.notApproved}
          />
          <time dateTime={createdAt}>{createdText}</time>
          <span className="tabular-nums">
            {countWords(report)} {t.research.report.words} · {calculateReadingMinutes(report)}{' '}
            {t.research.report.minutesRead} · {result.iterations} {t.research.report.drafts}
          </span>
        </div>
        <div role="group" aria-label={t.research.report.actions} className="no-print mt-5 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleCopyReport}>
            {isCopied ? <Check className="text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {isCopied ? t.research.report.copied : t.research.report.copy}
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadMarkdown}>
            <Download aria-hidden="true" />
            {t.research.report.downloadMarkdown}
          </Button>
          <Button variant="outline" size="sm" disabled={isExportingPdf} onClick={handleDownloadPdf}>
            <Download aria-hidden="true" />
            {t.research.report.downloadPdf}
          </Button>
        </div>
      </header>

      <QualityScores metrics={result.metrics} />

      <div className="pb-4">
        {sections.map((section) => (
          <ReportSection
            key={section.id}
            section={section}
            title={section.title ?? t.research.report.introSection}
            citations={citations}
          />
        ))}
      </div>

      {citations.length > 0 && <CitationList citations={citations} />}
    </article>
  );
}
