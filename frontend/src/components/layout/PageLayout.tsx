import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Navbar } from './Navbar';

interface PageLayoutProps {
  children: ReactNode;
  className?: string;
}

// Every page shares the navbar and the same content width and side padding.
export function PageLayout({ children, className }: PageLayoutProps): ReactNode {
  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className={cn('mx-auto w-full max-w-[76rem] px-5 sm:px-8', className)}>{children}</main>
    </div>
  );
}
