import { useEffect, useState, type ReactNode } from 'react';
import { en, type Translations } from '@/locales/en';
import { id } from '@/locales/id';
import { LanguageContext, Locale, type LanguageContextValue, type LocaleCode } from './languageContext';

interface LanguageProviderProps {
  children: ReactNode;
}

const STORAGE_KEY = 'locale';
const translationsByLocale: Record<LocaleCode, Translations> = { en, id };

export function LanguageProvider({ children }: LanguageProviderProps): ReactNode {
  const [locale, setLocale] = useState<LocaleCode>(readSavedLocale);

  // Screen readers pick their voice from the lang attribute on <html>.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function changeLocale(nextLocale: LocaleCode): void {
    setLocale(nextLocale);
    localStorage.setItem(STORAGE_KEY, nextLocale);
  }

  const value: LanguageContextValue = {
    locale,
    t: translationsByLocale[locale],
    changeLocale,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

function readSavedLocale(): LocaleCode {
  const savedLocale = localStorage.getItem(STORAGE_KEY);
  return isLocaleCode(savedLocale) ? savedLocale : Locale.ENGLISH;
}

function isLocaleCode(value: string | null): value is LocaleCode {
  return value === Locale.ENGLISH || value === Locale.INDONESIAN;
}
