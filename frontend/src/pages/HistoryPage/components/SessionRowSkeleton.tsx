import type { ReactNode } from 'react';

// Same footprint as SessionRow, so the list does not jump when data arrives.
export function SessionRowSkeleton(): ReactNode {
  return (
    <li className="space-y-2.5 py-6" aria-hidden="true">
      <div className="h-5 w-2/3 rounded-xs bg-sunken" />
      <div className="h-4 w-full max-w-[60ch] rounded-xs bg-sunken" />
      <div className="h-4 w-1/3 rounded-xs bg-sunken" />
    </li>
  );
}
