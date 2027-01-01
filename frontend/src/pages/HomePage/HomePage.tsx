import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageLayout } from '@/components/layout/PageLayout';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { RESEARCH_PRESETS } from '@/constants/researchPresets';
import { AgentPipeline } from './components/AgentPipeline';
import { ExampleQuestionList } from './components/ExampleQuestionList';
import { OutputList } from './components/OutputList';

const EXAMPLE_COUNT = 3;
const REPOSITORY_URL = 'https://github.com/felixsutanto/multi-agent-research-system';

export function HomePage(): ReactNode {
  const { t } = useLanguage();

  return (
    <PageLayout>
      <section className="grid gap-12 border-b border-line pt-14 pb-16 sm:pt-20 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <h1 className="max-w-[22ch] text-3xl font-semibold tracking-[-0.015em] text-ink sm:text-4xl">
            {t.home.title}
          </h1>
          <p className="mt-5 max-w-[60ch] text-lg text-ink-muted">{t.home.subtitle}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link to="/research">
                {t.home.startResearch}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link to="/history">{t.home.viewHistory}</Link>
            </Button>
          </div>
        </div>

        <aside className="lg:col-span-4 lg:col-start-9 lg:pt-2">
          <h2 className="text-sm font-semibold text-ink">{t.home.examplesTitle}</h2>
          <ExampleQuestionList presets={RESEARCH_PRESETS.slice(0, EXAMPLE_COUNT)} />
        </aside>
      </section>

      <section aria-labelledby="pipeline-title" className="py-16 sm:py-20">
        <h2 id="pipeline-title" className="text-2xl font-semibold tracking-[-0.01em] text-ink">
          {t.home.pipelineTitle}
        </h2>
        <p className="mt-3 max-w-[62ch] text-ink-muted">{t.home.pipelineIntro}</p>
        <AgentPipeline />
      </section>

      <section aria-labelledby="outputs-title" className="grid gap-8 border-t border-line py-16 lg:grid-cols-12">
        <h2 id="outputs-title" className="text-2xl font-semibold tracking-[-0.01em] text-ink lg:col-span-4">
          {t.home.outputsTitle}
        </h2>
        <OutputList className="lg:col-span-8" />
      </section>

      <footer className="flex flex-wrap justify-between gap-3 border-t border-line py-8 text-sm text-ink-muted">
        <p>{t.home.footer}</p>
        <a href={REPOSITORY_URL} className="text-action underline-offset-4 hover:underline">
          {t.home.source}
        </a>
      </footer>
    </PageLayout>
  );
}
