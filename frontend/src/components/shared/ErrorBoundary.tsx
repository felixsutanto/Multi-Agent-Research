import { Component, type ContextType, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { en } from '@/locales/en';
import { LanguageContext } from './languageContext';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

// Error boundaries must be class components: React has no hook for
// getDerivedStateFromError yet.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static contextType = LanguageContext;
  declare context: ContextType<typeof LanguageContext>;

  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render(): ReactNode {
    const { error } = this.state;
    if (error === null) {
      return this.props.children;
    }

    const t = this.context?.t ?? en;
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-5">
        <div role="alert" className="w-full max-w-lg rounded-lg border border-line-strong bg-surface p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 size-5 flex-none text-danger" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-semibold text-ink">{t.errorBoundary.title}</h1>
              <p className="mt-1 text-sm text-ink-muted">{t.errorBoundary.subtitle}</p>
            </div>
          </div>

          <pre className="mt-6 overflow-x-auto rounded-md bg-sunken p-4 font-mono text-xs text-ink">
            {error.message}
          </pre>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => window.location.reload()}>{t.errorBoundary.reload}</Button>
            <Button variant="outline" onClick={() => window.location.assign('/')}>
              {t.errorBoundary.goHome}
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
