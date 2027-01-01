import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageLayout } from '@/components/layout/PageLayout';
import { useConductResearch } from '@/hooks/useConductResearch';
import { useLanguage } from '@/hooks/useLanguage';
import { useResearchSession } from '@/hooks/useResearchSessions';
import type { ResearchRequest } from '@/types/research';
import { AgentTimeline } from './components/AgentTimeline';
import { ConnectionError } from './components/ConnectionError';
import { EmptyReport } from './components/EmptyReport';
import { ResearchForm } from './components/ResearchForm';
import { ResearchReport } from './components/ResearchReport';
import { RunningState } from './components/RunningState';

// URL parameters:
//   ?session=<id>  shows a run saved in history
//   ?query=<text>  prefills the form (used by "Run again" and the home page examples)
export function ResearchPage(): ReactNode {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionId = searchParams.get('session');
  const initialQuery = searchParams.get('query') ?? '';
  const conductResearch = useConductResearch();
  const savedSession = useResearchSession(sessionId);

  const isRunning = conductResearch.isPending;
  // The run that just finished is shown right away; anything else comes from history.
  const justFinishedResult = conductResearch.data?.sessionId === sessionId ? conductResearch.data : null;
  const result = isRunning ? null : (justFinishedResult ?? savedSession.data ?? null);
  const isSessionMissing = sessionId !== null && savedSession.isSuccess && savedSession.data === null;

  function handleSubmitResearch(request: ResearchRequest): void {
    conductResearch.mutate(request, {
      onSuccess: (finishedResult) => {
        setSearchParams({ session: finishedResult.sessionId });
        toast.success(t.research.started);
      },
      onError: () => toast.error(t.research.failed),
    });
  }

  return (
    <PageLayout className="grid gap-12 py-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14">
      <aside className="space-y-12">
        <section aria-labelledby="research-form-title">
          <h1 id="research-form-title" className="text-xl font-semibold text-ink">
            {t.research.title}
          </h1>
          <ResearchForm
            key={initialQuery}
            initialQuery={initialQuery}
            isRunning={isRunning}
            onSubmitResearch={handleSubmitResearch}
          />
        </section>

        {result && <AgentTimeline activities={result.agentActivities} />}
      </aside>

      <div className="min-w-0">
        {conductResearch.error && <ConnectionError message={conductResearch.error.message} />}
        <ResearchMain
          isRunning={isRunning}
          startedAtMs={conductResearch.submittedAt}
          reportView={result && <ResearchReport key={result.sessionId} result={result} />}
          emptyMessage={isSessionMissing ? t.research.sessionNotFound : t.research.emptyState}
        />
      </div>
    </PageLayout>
  );
}

interface ResearchMainProps {
  isRunning: boolean;
  startedAtMs: number;
  reportView: ReactNode;
  emptyMessage: string;
}

function ResearchMain({ isRunning, startedAtMs, reportView, emptyMessage }: ResearchMainProps): ReactNode {
  if (isRunning) {
    return <RunningState startedAtMs={startedAtMs} />;
  }

  if (reportView) {
    return reportView;
  }

  return <EmptyReport message={emptyMessage} />;
}
