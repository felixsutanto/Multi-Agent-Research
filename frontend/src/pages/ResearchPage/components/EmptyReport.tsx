import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

interface EmptyReportProps {
  message: string;
}

export function EmptyReport({ message }: EmptyReportProps): ReactNode {
  const { t } = useLanguage();

  return (
    <div className="rounded-lg border border-dashed border-line-strong px-6 py-14 sm:px-10">
      <h2 className="text-lg font-semibold text-ink">{t.research.emptyTitle}</h2>
      <p className="mt-2 max-w-[52ch] text-ink-muted">{message}</p>
    </div>
  );
}
