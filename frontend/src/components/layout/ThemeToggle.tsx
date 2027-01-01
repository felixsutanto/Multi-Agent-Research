import type { ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';

export function ThemeToggle(): ReactNode {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLanguage();

  function handleToggleTheme(): void {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }

  // Both icons are rendered; the "dark" class on <html> decides which one
  // shows, so the icon is right before the theme script has run.
  return (
    <Button variant="ghost" size="icon-sm" onClick={handleToggleTheme}>
      <Sun className="dark:hidden" />
      <Moon className="hidden dark:block" />
      <span className="sr-only">{t.nav.toggleTheme}</span>
    </Button>
  );
}
