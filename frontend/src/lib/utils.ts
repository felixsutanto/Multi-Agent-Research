import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// shadcn/ui components import cn from this path, so it stays here.
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
