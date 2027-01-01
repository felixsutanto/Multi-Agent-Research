import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageLayout } from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { useNowMs } from '@/hooks/useNowMs';
import { useDeleteResearchSession, useResearchSessions } from '@/hooks/useResearchSessions';
import { EmptyHistory } from './components/EmptyHistory';
import { SessionRow } from './components/SessionRow';
import { SessionRowSkeleton } from './components/SessionRowSkeleton';

const SKELETON_COUNT = 3;
const SKELETON_KEYS = Array.from({ length: SKELETON_COUNT }, (_, index) => `skeleton-${index}`);

export function HistoryPage(): ReactNode {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const nowMs = useNowMs();
  const sessionsQuery = useResearchSessions();
  const deleteSession = useDeleteResearchSession();
  const sessions = sessionsQuery.data ?? [];

  function handleRerun(query: string): void {
    const searchParams = new URLSearchParams({ query });
    navigate(`/research?${searchParams.toString()}`);
  }

  function handleDelete(sessionId: string): void {
    if (!window.confirm(t.history.deleteConfirm)) {
      return;
    }

    deleteSession.mutate(sessionId, { onError: () => toast.error(t.history.deleteFailed) });
  }

  return (
    <PageLayout className="py-12 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.015em] text-ink">{t.history.title}</h1>
          <p className="mt-2 text-ink-muted">{t.history.subtitle}</p>
        </div>
        <Button asChild>
          <Link to="/research">{t.history.newResearch}</Link>
        </Button>
      </div>

      <HistoryContent
        isLoading={sessionsQuery.isPending}
        loadingLabel={t.history.loading}
        sessionRows={sessions.map((session) => (
          <SessionRow
            key={session.sessionId}
            session={session}
            nowMs={nowMs}
            onRerun={handleRerun}
            onDelete={handleDelete}
          />
        ))}
      />
    </PageLayout>
  );
}

interface HistoryContentProps {
  isLoading: boolean;
  loadingLabel: string;
  sessionRows: ReactNode[];
}

function HistoryContent({ isLoading, loadingLabel, sessionRows }: HistoryContentProps): ReactNode {
  if (isLoading) {
    return (
      <ul aria-busy="true" aria-label={loadingLabel} className="divide-y divide-line">
        {SKELETON_KEYS.map((key) => (
          <SessionRowSkeleton key={key} />
        ))}
      </ul>
    );
  }

  if (sessionRows.length === 0) {
    return <EmptyHistory />;
  }

  return <ul className="divide-y divide-line">{sessionRows}</ul>;
}
