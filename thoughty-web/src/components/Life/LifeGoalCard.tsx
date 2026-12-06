import { useId } from 'react';

import type { LifeGoal } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { useQuietMode } from '../QuietMode/quietMode';
import type { LifeGoalProgress } from './lifeGoals';
import { goalNote, goalSentence, progressText, stateLabel, topicName, type LifeGoalTopic } from './lifeGoalText';

interface LifeGoalCardProps {
  readonly goal: LifeGoal;
  readonly topic: LifeGoalTopic;
  /** Null while the values it measures are being read. */
  readonly progress: LifeGoalProgress | null;
  readonly today: string;
  readonly language: Language;
  readonly onEdit?: () => void;
  readonly onDelete?: () => void;
  /** The name's heading level: 3 on the goals page, 4 in a dashboard's widget. */
  readonly level?: 3 | 4;
  readonly t: TranslationFunction;
}

const STATE_ICONS: Record<LifeGoalProgress['state'], string> = {
  reached: 'codicon-pass',
  onTrack: 'codicon-arrow-right',
  behind: 'codicon-history',
  over: 'codicon-info',
  ended: 'codicon-flag',
  noData: 'codicon-circle-large',
};

/**
 * One goal: what it measures and aims for, a bar of its progress with the numbers, where it stands, and a gentle word
 * when it is not where it aims. Quiet mode leaves the numbers and the bar out, and keeps where it stands in words.
 */
function LifeGoalCard({ goal, topic, progress, today, language, onEdit, onDelete, level = 3, t }: LifeGoalCardProps) {
  const Heading = level === 3 ? 'h3' : 'h4';
  const quiet = useQuietMode();
  const id = useId();
  const name = goal.name ?? topicName(topic);
  const sentence = goalSentence(goal, topic, language, t);
  const note = progress && !quiet ? goalNote(goal, progress, today, language, t) : null;
  const text = progress && !quiet ? progressText(goal, progress, language, t) : '';
  const showBar = progress?.current !== null && progress !== null && !quiet && goal.target > 0;
  const accent = progress?.state === 'reached' ? 'is-reached' : '';
  return (
    <article className={`life-card life-goal ${accent}`} aria-labelledby={`${id}-name`}>
      <span className="life-card-icon" aria-hidden="true">{topic.log ? '📚' : '🎯'}</span>
      <div className="life-card-text">
        <Heading id={`${id}-name`} className="life-goal-name">{name}</Heading>
        <p className="life-muted privacy-text">{goal.name ? `${topicName(topic)} · ${sentence}` : sentence}</p>
        {showBar && (
          <progress
            className="life-goal-bar"
            value={Math.min(progress.current!, goal.target)}
            max={goal.target}
            aria-label={`${name}: ${text}`}
          />
        )}
        <p className="life-goal-status">
          {progress && (
            <span className={`life-goal-state is-${progress.state}`}>
              <span className={`codicon ${STATE_ICONS[progress.state]}`} aria-hidden="true" /> {stateLabel(goal, progress, t)}
            </span>
          )}
          {text && <span className="privacy-text">{text}</span>}
        </p>
        {note && <p className="life-muted privacy-text">{note}</p>}
      </div>
      {(onEdit || onDelete) && (
        <div className="life-card-actions">
          {onEdit && (
            <button type="button" className="life-icon-button" onClick={onEdit} aria-label={t('lifeGoalEditNamed', { name })} title={t('lifeEdit')}>
              <span className="codicon codicon-edit" aria-hidden="true" />
            </button>
          )}
          {onDelete && (
            <button type="button" className="life-icon-button life-danger" onClick={onDelete} aria-label={t('lifeGoalDeleteNamed', { name })} title={t('lifeDelete')}>
              <span className="codicon codicon-trash" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default LifeGoalCard;
