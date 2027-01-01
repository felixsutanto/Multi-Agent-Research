import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import { BrandMark } from './BrandMark';
import { LanguageToggle } from './LanguageToggle';
import { ThemeToggle } from './ThemeToggle';

export function Navbar(): ReactNode {
  const { t } = useLanguage();
  const navItems = [
    { path: '/research', label: t.nav.research },
    { path: '/history', label: t.nav.history },
  ];

  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex h-14 w-full max-w-[76rem] items-center gap-6 px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 rounded-sm text-ink">
          <BrandMark className="h-4 w-[30px]" />
          <span className="hidden text-base font-semibold tracking-[-0.005em] sm:inline">{t.nav.brand}</span>
        </Link>

        <nav className="flex flex-1 items-center gap-1">
          {navItems.map((navItem) => (
            <NavLink
              key={navItem.path}
              to={navItem.path}
              className={({ isActive }) =>
                cn(
                  'rounded-sm px-2.5 py-1.5 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'text-ink underline decoration-action decoration-2 underline-offset-[10px]'
                    : 'text-ink-muted hover:text-ink',
                )
              }
            >
              {navItem.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
