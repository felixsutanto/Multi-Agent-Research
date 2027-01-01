import type { CSSProperties, ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { LanguageProvider } from '@/components/shared/LanguageProvider';
import { ReactQueryProvider } from '@/components/shared/ReactQueryProvider';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import { HistoryPage } from '@/pages/HistoryPage';
import { HomePage } from '@/pages/HomePage';
import { ResearchPage } from '@/pages/ResearchPage';

// Sonner reads these variables, so toasts use the same surface, ink and line
// tokens as the rest of the app.
const TOASTER_STYLE = {
  '--normal-bg': 'var(--surface)',
  '--normal-text': 'var(--ink)',
  '--normal-border': 'var(--line-strong)',
  '--border-radius': '6px',
} as CSSProperties;

// Providers wrap the router so every page can use theme, language and queries.
// Routes replace the Next.js app/ folder (page.tsx, research/, history/).
export function App(): ReactNode {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ErrorBoundary>
          <ReactQueryProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/research" element={<ResearchPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
            <Toaster position="bottom-right" style={TOASTER_STYLE} />
          </ReactQueryProvider>
        </ErrorBoundary>
      </LanguageProvider>
    </ThemeProvider>
  );
}
