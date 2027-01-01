import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';

export function EmptyHistory(): ReactNode {
  const { t } = useLanguage();

  return (
    <div className="py-14">
      <h2 className="text-lg font-semibold text-ink">{t.history.emptyTitle}</h2>
      <p className="mt-2 max-w-[52ch] text-ink-muted">{t.history.emptyDescription}</p>
      <Button className="mt-6" asChild>
        <Link to="/research">{t.history.startResearch}</Link>
      </Button>
    </div>
  );
}
