import { Link } from 'react-router-dom';

import { goalProgress } from '../Life/lifeGoals';
import { goalSentence, goalTopic, progressText, stateLabel, topicName } from '../Life/lifeGoalText';
import { useLifeAreas, useLifeInputs } from '../Life/useLife';
import { useLifeGoals, useLifeGoalsData } from '../Life/useLifeGoals';
import { getLifeGoalsPath } from '../../types/navigation';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import './StatsGoals.css';

type Translate = (key: string, params?: Record<string, string | number>) => string;

interface StatsLifeGoalsPanelProps {
  readonly themeClass: 'light' | 'dark';
  readonly language: Language;
  readonly t: Translate;
}

/**
 * Life tracking's goals beside the diaries' writing goal (ADR 0029 › Goals, targets and habits): each with where it
 * stands and its progress, and a way to the goals page. Stats leaves it out in quiet mode, as it does the writing goal.
 */
export default function StatsLifeGoalsPanel({ themeClass, language, t }: StatsLifeGoalsPanelProps) {
  const today = writersToday();
  const goals = useLifeGoals();
  const inputs = useLifeInputs();
  const areas = useLifeAreas();
  const data = useLifeGoalsData(goals.data?.goals, today);
  const areaName = (areaId: number) => areas.data?.areas.find((area) => area.id === areaId)?.name ?? '';
  const list = goals.data?.goals ?? [];
  return (
    <section className={`chart-card goal-card ${themeClass}`} aria-labelledby="life-goals-stats-heading">
      <h2 id="life-goals-stats-heading">{t('lifeGoalsStatsTitle')}</h2>
      {goals.isSuccess && list.length === 0 && <p className="goal-hint">{t('lifeGoalsStatsEmpty')}</p>}
      {list.length > 0 && (
        <ul className="goal-list">
          {list.map((goal) => {
            const topic = goalTopic(goal, data.metrics, inputs.data?.logs ?? [], areaName);
            if (!topic) return null;
            const progress = data.ready
              ? goalProgress(goal, { metric: topic.metric, values: data.values.values(), items: goal.logId === null ? [] : data.items.get(goal.logId) }, today)
              : null;
            const text = progress ? progressText(goal, progress, language, t) : '';
            return (
              <li key={goal.id} className="goal-list-item">
                <p className="goal-target">{goal.name ?? topicName(topic)}</p>
                <p className="goal-hint privacy-text">{goalSentence(goal, topic, language, t)}</p>
                {progress && progress.current !== null && goal.target > 0 && (
                  <progress className="goal-progress-bar" value={Math.min(progress.current, goal.target)} max={goal.target} aria-label={`${goal.name ?? topicName(topic)}: ${text}`} />
                )}
                {progress && (
                  <p className="goal-progress-text">
                    {text && <span className="privacy-text">{text}</span>}
                    <span className={progress.state === 'reached' ? 'goal-met-badge' : undefined}>{stateLabel(goal, progress, t)}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Link className={`goal-manage-btn ${themeClass}`} to={getLifeGoalsPath()}>{t('lifeGoalsStatsOpen')}</Link>
    </section>
  );
}
