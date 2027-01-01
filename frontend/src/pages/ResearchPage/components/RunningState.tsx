import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useNowMs } from '@/hooks/useNowMs';
import { AGENT_NAMES } from '@/types/research';
import { formatElapsed } from '@/utils/time';

interface RunningStateProps {
  startedAtMs: number;
}

const CLOCK_REFRESH_MS = 1000;

// The API answers once, at the end of the run, so this view does not pretend
// to know which agent is working. It shows the elapsed time and the order the
// agents will run in.
export function RunningState({ startedAtMs }: RunningStateProps): ReactNode {
  const { t } = useLanguage();
  const nowMs = useNowMs(CLOCK_REFRESH_MS);

  return (
    <section
      aria-labelledby="running-title"
      aria-live="polite"
      className="rounded-lg border border-line bg-surface p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="running-title" className="text-lg font-semibold text-ink">
          {t.research.running.title}
        </h2>
        <p className="text-sm text-ink-muted">
          {t.research.running.elapsed}{' '}
          <span className="font-mono text-ink tabular-nums">{formatElapsed(nowMs - startedAtMs)}</span>
        </p>
      </div>
      <p className="mt-3 max-w-[60ch] text-ink-muted">{t.research.running.body}</p>

      <ol className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-sm text-ink-muted">
        {AGENT_NAMES.map((agentName, index) => (
          <li key={agentName} className="flex items-baseline gap-1.5">
            <span className="font-mono text-xs text-ink-faint">{index + 1}</span>
            {t.agents[agentName]}
          </li>
        ))}
      </ol>
    </section>
  );
}
