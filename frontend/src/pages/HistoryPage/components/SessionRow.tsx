import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { ApprovalStatus } from '@/components/shared/ApprovalStatus';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import type { ResearchResult } from '@/types/research';
import { formatRelativeTime } from '@/utils/time';
import { toPercent, toPlainText, truncate } from '@/utils/text';

interface SessionRowProps {
  session: ResearchResult;
  nowMs: number;
  onRerun: (query: string) => void;
  onDelete: (sessionId: string) => void;
}

const MAX_PREVIEW_LENGTH = 220;

export function SessionRow({ session, nowMs, onRerun, onDelete }: SessionRowProps): ReactNode {
  const { t, locale } = useLanguage();
  const { overallScore } = session.metrics;
  const reportPath = `/research?session=${session.sessionId}`;

  return (
    <li className="grid gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-ink">
          <Link to={reportPath} className="hover:text-action">
            {session.query}
          </Link>
        </h2>
        <p className="mt-1.5 line-clamp-2 max-w-[70ch] text-sm text-ink-muted">
          {truncate(toPlainText(session.report), MAX_PREVIEW_LENGTH)}
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-muted">
          <time dateTime={session.createdAt}>{formatRelativeTime(session.createdAt, nowMs, locale)}</time>
          <ApprovalStatus
            isApproved={session.isApproved}
            approvedLabel={t.history.approved}
            notApprovedLabel={t.history.notApproved}
          />
          {overallScore !== null && (
            <span className="tabular-nums">
              {t.history.quality} <span className="font-mono text-ink">{toPercent(overallScore)}%</span>
            </span>
          )}
          <span className="tabular-nums">
            <span className="font-mono text-ink">{session.citations.length}</span> {t.history.citations}
          </span>
          <span className="tabular-nums">
            <span className="font-mono text-ink">{session.agentActivities.length}</span> {t.history.agentActions}
          </span>
        </p>
      </div>

      <div className="flex items-start gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link to={reportPath}>{t.history.viewReport}</Link>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onRerun(session.query)}>
          {t.history.rerun}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="hover:bg-danger-tint hover:text-danger"
          onClick={() => onDelete(session.sessionId)}
        >
          <Trash2 aria-hidden="true" />
          <span className="sr-only">{t.history.delete}</span>
        </Button>
      </div>
    </li>
  );
}
