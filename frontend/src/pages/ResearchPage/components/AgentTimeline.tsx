import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { AgentActivity } from '@/types/research';
import { AgentActivityItem } from './AgentActivityItem';

interface AgentTimelineProps {
  activities: AgentActivity[];
}

export function AgentTimeline({ activities }: AgentTimelineProps): ReactNode {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="run-log-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="run-log-title" className="text-base font-semibold text-ink">
          {t.research.timeline.title}
        </h2>
        <p className="font-mono text-xs text-ink-muted">
          {activities.length} {t.research.timeline.steps}
        </p>
      </div>

      <ol className="mt-4 border-l border-line-strong">
        {activities.map((activity, index) => (
          <AgentActivityItem
            key={`${activity.agent}-${activity.timestamp}-${index}`}
            activity={activity}
            stepNumber={index + 1}
          />
        ))}
      </ol>
    </section>
  );
}
