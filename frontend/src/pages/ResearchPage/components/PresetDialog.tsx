import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { RESEARCH_PRESETS } from '@/constants/researchPresets';
import { useLanguage } from '@/hooks/useLanguage';

interface PresetDialogProps {
  isDisabled: boolean;
  onSelectPreset: (query: string) => void;
}

export function PresetDialog({ isDisabled, onSelectPreset }: PresetDialogProps): ReactNode {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  function handleSelectPreset(query: string): void {
    onSelectPreset(query);
    setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="link" size="sm" className="mt-2 text-sm" disabled={isDisabled}>
          {t.research.form.browsePresets}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t.research.presets.title}</DialogTitle>
          <DialogDescription>{t.research.presets.description}</DialogDescription>
        </DialogHeader>

        <ul className="divide-y divide-line border-y border-line">
          {RESEARCH_PRESETS.map((preset) => (
            <li key={preset.id}>
              <button
                type="button"
                className="group w-full px-1 py-3.5 text-left transition-colors duration-150 hover:bg-sunken"
                onClick={() => handleSelectPreset(preset.query)}
              >
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-medium text-ink group-hover:text-action">{preset.title}</span>
                  <span className="text-xs text-ink-muted">{t.research.presets.categories[preset.category]}</span>
                </span>
                <span className="mt-1 block text-sm text-ink-muted">{preset.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
