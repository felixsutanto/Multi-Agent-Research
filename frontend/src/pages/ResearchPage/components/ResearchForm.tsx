import type { KeyboardEvent, ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/hooks/useLanguage';
import type { ResearchRequest } from '@/types/research';
import { PresetDialog } from './PresetDialog';

interface ResearchFormProps {
  initialQuery: string;
  isRunning: boolean;
  onSubmitResearch: (request: ResearchRequest) => void;
}

// Limits match ResearchRequest in the FastAPI backend (src/api/main.py).
const MIN_QUERY_LENGTH = 10;
const MIN_ITERATIONS = 1;
const MAX_ITERATIONS = 5;
// One round is the fastest setting on free hosting tiers.
const DEFAULT_ITERATIONS = 1;
const ITERATION_OPTIONS = Array.from({ length: MAX_ITERATIONS }, (_, index) => index + MIN_ITERATIONS);

const researchFormSchema = z.object({
  query: z.string().trim().min(MIN_QUERY_LENGTH),
  maxIterations: z.number().int().min(MIN_ITERATIONS).max(MAX_ITERATIONS),
  includeEvaluation: z.boolean(),
});

export function ResearchForm({ initialQuery, isRunning, onSubmitResearch }: ResearchFormProps): ReactNode {
  const { t } = useLanguage();
  const form = useForm<ResearchRequest>({
    resolver: zodResolver(researchFormSchema),
    defaultValues: {
      query: initialQuery,
      maxIterations: DEFAULT_ITERATIONS,
      includeEvaluation: true,
    },
    mode: 'onChange',
  });

  const submitForm = form.handleSubmit(onSubmitResearch);
  const query = useWatch({ control: form.control, name: 'query' });
  const isQueryEmpty = query.trim() === '';

  function handleQueryKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    const isSubmitShortcut = event.key === 'Enter' && (event.ctrlKey || event.metaKey);
    if (!isSubmitShortcut) {
      return;
    }

    event.preventDefault();
    void submitForm();
  }

  function handleSelectPreset(query: string): void {
    form.setValue('query', query, { shouldValidate: true });
    toast.success(t.research.form.presetLoaded);
  }

  const queryError = form.formState.errors.query;

  return (
    <form className="mt-5 space-y-6" onSubmit={submitForm} noValidate>
      <div>
        <Label htmlFor="research-query" className="text-sm font-medium text-ink">
          {t.research.form.queryLabel}
        </Label>
        <Textarea
          {...form.register('query')}
          id="research-query"
          rows={6}
          placeholder={t.research.form.placeholder}
          className="mt-2 resize-y"
          disabled={isRunning}
          aria-invalid={queryError !== undefined}
          aria-describedby="research-query-hint"
          onKeyDown={handleQueryKeyDown}
        />
        {queryError ? (
          <p id="research-query-hint" className="mt-2 flex items-center gap-1.5 text-sm text-danger">
            <CircleAlert className="size-4 flex-none" aria-hidden="true" />
            {t.research.form.queryTooShort}
          </p>
        ) : (
          <p id="research-query-hint" className="mt-2 text-xs text-ink-muted">
            {t.research.form.queryHint}
          </p>
        )}
        <PresetDialog isDisabled={isRunning} onSelectPreset={handleSelectPreset} />
      </div>

      <fieldset className="space-y-3 border-t border-line pt-5" disabled={isRunning}>
        <legend className="sr-only">{t.research.form.optionsLegend}</legend>
        <div className="flex items-center gap-2.5">
          <input
            {...form.register('includeEvaluation')}
            id="include-evaluation"
            type="checkbox"
            className="size-4 rounded-xs accent-action"
          />
          <Label htmlFor="include-evaluation" className="cursor-pointer text-sm font-normal text-ink">
            {t.research.form.includeEvaluation}
          </Label>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="max-iterations" className="text-sm font-normal text-ink">
            {t.research.form.maxIterations}
          </Label>
          <select
            {...form.register('maxIterations', { valueAsNumber: true })}
            id="max-iterations"
            className="h-8 rounded-md border border-line-strong bg-surface px-2 font-mono text-sm text-ink"
          >
            {ITERATION_OPTIONS.map((iterationCount) => (
              <option key={iterationCount} value={iterationCount}>
                {iterationCount}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <Button type="submit" size="lg" className="w-full" disabled={isRunning || isQueryEmpty}>
        {isRunning ? (
          t.research.form.researching
        ) : (
          <>
            {t.research.form.startResearch}
            <ArrowRight aria-hidden="true" />
          </>
        )}
      </Button>
    </form>
  );
}
