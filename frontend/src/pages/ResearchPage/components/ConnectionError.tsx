import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

interface ConnectionErrorProps {
  message: string;
}

export function ConnectionError({ message }: ConnectionErrorProps): ReactNode {
  const { t } = useLanguage();

  return (
    <div role="alert" className="mb-8 flex items-start gap-3 rounded-md border border-danger/35 bg-danger-tint p-4">
      <CircleAlert className="mt-0.5 size-5 flex-none text-danger" aria-hidden="true" />
      <div>
        <h2 className="font-semibold text-ink">{t.research.errors.title}</h2>
        <p className="mt-1 font-mono text-xs text-ink">{message}</p>
        <p className="mt-2 text-sm text-ink-muted">{t.research.errors.hint}</p>
      </div>
    </div>
  );
}
