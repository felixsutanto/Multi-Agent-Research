import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { Citation } from '@/types/research';
import { getHostname } from '@/utils/text';
import { isSafeUrl } from '@/utils/url';

interface CitationListProps {
  citations: Citation[];
}

export function CitationList({ citations }: CitationListProps): ReactNode {
  const { t } = useLanguage();
  const linkableCitations = citations.filter((citation) => isSafeUrl(citation.url));

  return (
    <section aria-labelledby="sources-title" className="mt-12 border-t border-line pt-6">
      <h3 id="sources-title" className="text-xl font-semibold tracking-[-0.01em] text-ink">
        {t.research.report.sources}
      </h3>
      <ol className="mt-4 space-y-3">
        {linkableCitations.map((citation) => (
          <li key={citation.id} id={`source-${citation.id}`} className="grid grid-cols-[2.25rem_minmax(0,1fr)] text-sm">
            <span className="font-mono text-ink-faint tabular-nums">[{citation.id}]</span>
            <span className="min-w-0">
              <a
                href={citation.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:text-action hover:decoration-action"
              >
                {citation.title}
              </a>
              <span className="block truncate font-mono text-xs text-ink-muted">{getHostname(citation.url)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
