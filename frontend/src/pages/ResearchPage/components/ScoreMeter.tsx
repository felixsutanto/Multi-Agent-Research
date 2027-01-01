import type { ReactNode } from 'react';
import { toPercent } from '@/utils/text';

interface ScoreMeterProps {
  label: string;
  score: number | null;
  emptyLabel: string;
}

// One labelled bar. The number is always printed, so the bar is never the
// only way to read the score.
export function ScoreMeter({ label, score, emptyLabel }: ScoreMeterProps): ReactNode {
  const percent = score === null ? null : toPercent(score);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink">{label}</span>
        <span className="font-mono text-ink tabular-nums">{percent === null ? emptyLabel : `${percent}%`}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
        className="mt-1.5 h-2 overflow-hidden rounded-xs bg-sunken"
      >
        {percent !== null && <div className="h-full rounded-xs bg-action" style={{ width: `${percent}%` }} />}
      </div>
    </div>
  );
}
