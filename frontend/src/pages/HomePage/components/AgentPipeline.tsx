import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import { AGENT_NAMES } from '@/types/research';

const REVIEWING_AGENT = 'critic';

// The five agents as one ordered track, with the critic's return path drawn
// under the last two steps. It reads top to bottom on small screens.
export function AgentPipeline(): ReactNode {
  const { t } = useLanguage();

  return (
    <div className="mt-10">
      <ol className="grid border-l border-line-strong lg:grid-cols-5 lg:border-t lg:border-l-0">
        {AGENT_NAMES.map((agentName, index) => {
          const step = t.home.steps[agentName];
          const isReviewer = agentName === REVIEWING_AGENT;
          return (
            <li key={agentName} className="relative pb-8 pl-6 lg:pt-6 lg:pr-6 lg:pb-0 lg:pl-0">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-1.5 -left-[5px] size-[9px] rounded-[2px] lg:-top-[5px] lg:left-0',
                  isReviewer ? 'bg-action' : 'bg-ink',
                )}
              />
              <h3 className="flex items-baseline gap-2 text-base font-semibold text-ink">
                <span className="font-mono text-xs font-medium text-ink-faint">{index + 1}</span>
                {t.agents[agentName]}
              </h3>
              <p className="mt-2 text-sm text-ink-muted">{step.description}</p>
              <p className="mt-3 font-mono text-xs text-ink-faint">
                {t.home.handsOn}: <span className="text-ink">{step.output}</span>
              </p>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid lg:grid-cols-5">
        <div className="flex items-start gap-3 rounded-md bg-action-tint px-4 py-3 lg:col-span-2 lg:col-start-4">
          <ReturnArrow />
          <p className="text-sm text-ink">{t.home.loopNote}</p>
        </div>
      </div>
    </div>
  );
}

function ReturnArrow(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 size-5 flex-none text-action">
      <path d="M20 7v4a4 4 0 0 1-4 4H5" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M9 11l-4 4 4 4" fill="none" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}
