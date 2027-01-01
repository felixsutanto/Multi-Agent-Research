import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import type { AgentActivity } from '@/types/research';

interface AgentActivityItemProps {
  activity: AgentActivity;
  stepNumber: number;
}

const REVIEWING_AGENT = 'critic';

export function AgentActivityItem({ activity, stepNumber }: AgentActivityItemProps): ReactNode {
  const { t, locale } = useLanguage();
  const detailEntries = listScalarDetails(activity.details);
  const timeText = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' }).format(Date.parse(activity.timestamp));
  const isReviewer = activity.agent === REVIEWING_AGENT;

  return (
    <li className="relative pb-5 pl-5 last:pb-0">
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-[7px] -left-[4px] size-[7px] rounded-[1px]',
          isReviewer ? 'bg-action' : 'bg-ink-muted',
        )}
      />
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-ink">
          <span className="sr-only">{stepNumber}. </span>
          {t.agents[activity.agent]}
        </p>
        <time dateTime={activity.timestamp} className="font-mono text-xs text-ink-faint tabular-nums">
          {timeText}
        </time>
      </div>
      <p className="mt-0.5 font-mono text-xs text-ink-muted">{formatAction(activity.action)}</p>

      {detailEntries.length > 0 && (
        <dl className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-xs">
          {detailEntries.map(([key, value]) => (
            <div key={key} className="flex gap-1">
              <dt className="text-ink-faint">{formatAction(key)}</dt>
              <dd className="text-ink">{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}

// "review_complete" -> "review complete"
function formatAction(action: string): string {
  return action.replaceAll('_', ' ');
}

// Nested values such as tool_calls are left out; they belong in the run trace.
function listScalarDetails(details: Record<string, unknown> | null): [string, string | number | boolean][] {
  if (details === null) {
    return [];
  }

  return Object.entries(details).filter(
    (entry): entry is [string, string | number | boolean] =>
      typeof entry[1] === 'string' || typeof entry[1] === 'number' || typeof entry[1] === 'boolean',
  );
}
