import { createContext } from 'react';
import type { Translations } from '@/locales/en';

export const Locale = Object.freeze({
  ENGLISH: 'en',
  INDONESIAN: 'id',
} as const);

export type LocaleCode = (typeof Locale)[keyof typeof Locale];

export interface LanguageContextValue {
  locale: LocaleCode;
  t: Translations;
  changeLocale: (locale: LocaleCode) => void;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);
