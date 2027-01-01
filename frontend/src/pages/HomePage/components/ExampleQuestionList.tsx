import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ResearchPreset } from '@/constants/researchPresets';

interface ExampleQuestionListProps {
  presets: readonly ResearchPreset[];
}

// Each example opens the research page with the question already filled in.
export function ExampleQuestionList({ presets }: ExampleQuestionListProps): ReactNode {
  return (
    <ul className="mt-3 divide-y divide-line border-y border-line">
      {presets.map((preset) => (
        <li key={preset.id}>
          <Link
            to={`/research?${new URLSearchParams({ query: preset.query }).toString()}`}
            className="group block py-3.5 text-sm"
          >
            <span className="font-medium text-ink group-hover:text-action">{preset.title}</span>
            <span className="mt-0.5 block text-ink-muted">{preset.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
