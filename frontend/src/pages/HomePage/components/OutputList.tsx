import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

interface OutputListProps {
  className?: string;
}

const OUTPUT_KEYS = ['report', 'scores', 'approval', 'export'] as const;

export function OutputList({ className }: OutputListProps): ReactNode {
  const { t } = useLanguage();

  return (
    <dl className={cn('grid gap-x-10 gap-y-7 sm:grid-cols-2', className)}>
      {OUTPUT_KEYS.map((outputKey) => (
        <div key={outputKey}>
          <dt className="font-semibold text-ink">{t.home.outputs[outputKey].title}</dt>
          <dd className="mt-1.5 text-ink-muted">{t.home.outputs[outputKey].description}</dd>
        </div>
      ))}
    </dl>
  );
}
