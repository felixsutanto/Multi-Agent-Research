import type { ReactNode } from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

interface ThemeProviderProps {
  children: ReactNode;
}

// next-themes is a plain React library despite its name; it needs no Next.js.
// It stores the choice and sets the "dark" class on <html>.
export function ThemeProvider({ children }: ThemeProviderProps): ReactNode {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
