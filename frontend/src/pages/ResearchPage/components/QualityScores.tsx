import type { ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { Translations } from '@/locales/en';
import type { QualityMetrics } from '@/types/research';
import { toPercent } from '@/utils/text';
import { ScoreMeter } from './ScoreMeter';

interface QualityScoresProps {
  metrics: QualityMetrics;
}

type QualityLevelKey = keyof Translations['research']['metrics']['levels'];

// Checked from the top; the first level whose minimum is met wins.
const QUALITY_LEVELS: readonly { minPercent: number; labelKey: QualityLevelKey }[] = [
  { minPercent: 90, labelKey: 'excellent' },
  { minPercent: 80, labelKey: 'good' },
  { minPercent: 70, labelKey: 'fair' },
  { minPercent: 0, labelKey: 'low' },
];

export function QualityScores({ metrics }: QualityScoresProps): ReactNode {
  const { t } = useLanguage();
  const { overallScore } = metrics;

  if (overallScore === null) {
    return (
      <section aria-labelledby="quality-title" className="border-b border-line py-6">
        <h3 id="quality-title" className="text-sm font-semibold text-ink">
          {t.research.metrics.title}
        </h3>
        <p className="mt-1 text-sm text-ink-muted">{t.research.metrics.notScored}</p>
      </section>
    );
  }

  const overallPercent = toPercent(overallScore);
  const scoreRows = [
    { key: 'context', label: t.research.metrics.contextRelevance, score: metrics.contextRelevance },
    { key: 'groundedness', label: t.research.metrics.groundedness, score: metrics.groundedness },
    { key: 'answer', label: t.research.metrics.answerRelevance, score: metrics.answerRelevance },
  ];

  return (
    <section aria-labelledby="quality-title" className="border-b border-line py-6">
      <h3 id="quality-title" className="text-sm font-semibold text-ink">
        {t.research.metrics.title}
      </h3>
      <div className="mt-4 grid gap-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-10">
        <div>
          <p className="text-sm text-ink-muted">{t.research.metrics.overallScore}</p>
          <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{overallPercent}%</p>
          <p className="text-sm text-ink-muted">{t.research.metrics.levels[findQualityLevel(overallPercent)]}</p>
        </div>
        <div>
          <ul className="space-y-3">
            {scoreRows.map((scoreRow) => (
              <li key={scoreRow.key}>
                <ScoreMeter
                  label={scoreRow.label}
                  score={scoreRow.score}
                  emptyLabel={t.research.metrics.notAvailable}
                />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-muted">{t.research.metrics.scaleNote}</p>
        </div>
      </div>
    </section>
  );
}

function findQualityLevel(percent: number): QualityLevelKey {
  const level = QUALITY_LEVELS.find((candidate) => percent >= candidate.minPercent);
  return level?.labelKey ?? 'low';
}
