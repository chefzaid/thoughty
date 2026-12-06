import { useEffect, useState } from 'react';

import type { LifeEventMark } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { useLifeEventActions } from './useLifeEvents';

interface LifeEventOnSaveProps {
  /** The entry just saved and the mark its Achievement or Misfortune template gave it; mounted once per save. */
  readonly entryId: number;
  readonly mark: LifeEventMark;
  readonly theme?: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * Marks an entry written from the Achievement or Misfortune template as a life event once it is saved (ADR 0029 › Life
 * timeline, events and state spans), as **Mark as a life event** would, so the timeline and the year's lists show it.
 * Nothing shows unless the mark fails: the entry stays saved, and its More actions menu can mark it again.
 */
export default function LifeEventOnSave({ entryId, mark, theme, t }: LifeEventOnSaveProps) {
  const { mark: markEvent } = useLifeEventActions();
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    void markEvent(entryId, mark).then((outcome) => {
      if (current && outcome) setProblem(outcome);
    });
    return () => {
      current = false;
    };
    // One mark per saved entry: this is mounted afresh for each save, and setting the same mark again changes nothing
  }, [entryId, mark, markEvent]);
  if (!problem) return null;
  return (
    <p role="alert" className={`mb-4 text-sm ${theme === 'light' ? 'text-red-700' : 'text-red-300'}`}>
      {t('lifeEventComposerFailed', { reason: t(problem) })}
    </p>
  );
}
