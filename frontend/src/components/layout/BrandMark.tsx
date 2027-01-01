import type { ReactNode } from 'react';

interface BrandMarkProps {
  className?: string;
}

// Five agents in a row. The arc is the critic sending a draft back to the
// synthesizer; the critic's square is the only one in the action color.
export function BrandMark({ className }: BrandMarkProps): ReactNode {
  return (
    <svg viewBox="0 0 30 16" aria-hidden="true" className={className}>
      <path d="M1 11.5h28" className="stroke-line-strong" strokeWidth="1" />
      <rect x="0" y="9" width="5" height="5" rx="1" className="fill-ink" />
      <rect x="6.25" y="9" width="5" height="5" rx="1" className="fill-ink" />
      <rect x="12.5" y="9" width="5" height="5" rx="1" className="fill-ink" />
      <rect x="18.75" y="9" width="5" height="5" rx="1" className="fill-ink" />
      <rect x="25" y="9" width="5" height="5" rx="1" className="fill-action" />
      <path d="M27.5 7.5C27.5 2.5 21.25 2.5 21.25 7.5" fill="none" className="stroke-action" strokeWidth="1.5" />
    </svg>
  );
}
