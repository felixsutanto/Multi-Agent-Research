import type { ReactNode } from 'react';
import { Locale } from '@/components/shared/languageContext';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

const LANGUAGE_OPTIONS = [
  { locale: Locale.ENGLISH, code: 'EN', name: 'English' },
  { locale: Locale.INDONESIAN, code: 'ID', name: 'Bahasa Indonesia' },
] as const;

// Two languages fit on screen, so both stay visible instead of hiding in a menu.
export function LanguageToggle(): ReactNode {
  const { locale, changeLocale, t } = useLanguage();

  return (
    <div role="group" aria-label={t.nav.language} className="flex rounded-md border border-line p-0.5">
      {LANGUAGE_OPTIONS.map((option) => {
        const isActive = locale === option.locale;
        return (
          <button
            key={option.locale}
            type="button"
            lang={option.locale}
            aria-pressed={isActive}
            title={option.name}
            className={cn(
              'h-7 min-w-8 rounded-sm px-2 font-mono text-xs font-medium transition-colors duration-150',
              isActive ? 'bg-sunken text-ink' : 'text-ink-muted hover:text-ink',
            )}
            onClick={() => changeLocale(option.locale)}
          >
            {option.code}
          </button>
        );
      })}
    </div>
  );
}
