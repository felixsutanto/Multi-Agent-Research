import type { ReactNode } from 'react';
import type { Citation } from '@/types/research';
import type { ReportSection as ReportSectionData } from '@/utils/markdown';
import { MarkdownContent } from './MarkdownContent';

interface ReportSectionProps {
  section: ReportSectionData;
  title: string;
  citations: Citation[];
}

export function ReportSection({ section, title, citations }: ReportSectionProps): ReactNode {
  const headingId = `${section.id}-title`;

  return (
    <section aria-labelledby={headingId} className="pt-8">
      <h3 id={headingId} className="scroll-mt-6 font-sans text-xl font-semibold tracking-[-0.01em] text-ink">
        {title}
      </h3>
      <MarkdownContent blocks={section.blocks} citations={citations} />
    </section>
  );
}
