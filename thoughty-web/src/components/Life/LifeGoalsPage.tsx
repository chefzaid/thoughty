import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import PageHeader from '../PageHeader/PageHeader';
import type { LifeGoal, LifeGoalDraft, LifeMetric } from '../../services/api';
import { getPathForView } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import LifeGoalCard from './LifeGoalCard';
import LifeGoalForm from './LifeGoalForm';
import LifeHabitsSection from './LifeHabitsSection';
import type { LifePageProps } from './LifeOverviewPage';
import LifeWeekProgram from './LifeWeekProgram';
import { goalProgress } from './lifeGoals';
import { goalTopic, topicName } from './lifeGoalText';
import { habitsOf } from './lifeHabits';
import { plannedMetrics } from './lifeWeekPlan';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useHabitCheck, useLifeGoalActions, useLifeGoals, useLifeGoalsData } from './useLifeGoals';
import './Life.css';
import './LifeGoals.css';

/**
 * `/life/goals` (ADR 0029 › Goals, targets and habits): the writer's goals on their metrics and logs with their progress,
 * set, changed and let go here; their habits to check off with their streaks; and their typical week program beside
 * what happened. Everything is worked out from the values and items of the areas involved, on the writer's day.
 */
function LifeGoalsPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const today = writersToday();
  const goals = useLifeGoals();
  const actions = useLifeGoalActions();
  const check = useHabitCheck();
  const inputs = useLifeInputs();
  const areas = useLifeAreas();
  const data = useLifeGoalsData(goals.data?.goals, today);
  const [form, setForm] = useState<'add' | number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LifeGoal | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  const allAreas = useMemo(() => areas.data?.areas ?? [], [areas.data]);
  const tracked = useMemo(() => new Set(allAreas.filter((area) => !area.archived).map((area) => area.id)), [allAreas]);
  const metrics = useMemo(() => data.metrics.filter((metric: LifeMetric) => tracked.has(metric.areaId)), [data.metrics, tracked]);
  const logs = useMemo(() => (inputs.data?.logs ?? []).filter((log) => !log.archived && tracked.has(log.areaId)), [inputs.data, tracked]);
  const areaName = (areaId: number) => allAreas.find((area) => area.id === areaId)?.name ?? '';
  const list = goals.data?.goals ?? [];
  const isFull = goals.data !== undefined && list.length >= goals.data.limit;
  const loading = goals.isPending || inputs.isPending || areas.isPending;
  const failed = goals.isError || data.failed;

  const report = (outcome: string | null, done: string) => {
    setError(outcome ? t(outcome) : '');
    setStatus(outcome ? '' : done);
  };
  const save = async (draft: LifeGoalDraft, goal?: LifeGoal): Promise<string | null> => {
    const outcome = goal ? await actions.update(goal.id, draft) : await actions.create(draft);
    if (outcome) return t(outcome);
    setForm(null);
    report(null, t(goal ? 'lifeGoalSaved' : 'lifeGoalAdded'));
    return null;
  };
  const confirmDelete = async () => {
    const goal = pendingDelete;
    setPendingDelete(null);
    if (!goal) return;
    report(await actions.remove(goal.id), t('lifeGoalDeleted'));
    titleRef.current?.focus();
  };
  const checkHabit = (metric: LifeMetric, period: string, done: boolean) => {
    void check(metric, period, done).then((outcome) => report(outcome, t(done ? 'lifeHabitChecked' : 'lifeHabitUnchecked', { name: metric.name })));
  };
  const formOf = (goal?: LifeGoal) => (
    <LifeGoalForm goal={goal} metrics={metrics} logs={logs} areaName={areaName} onSubmit={(draft) => save(draft, goal)} onCancel={() => setForm(null)} t={t} />
  );

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeGoalsTitle')}
        subtitle={t('lifeGoalsIntro')}
        theme={theme}
        titleRef={titleRef}
        back={{ label: t('lifeAllAreas'), onClick: () => void navigate(getPathForView('life')) }}
        actions={form === null && goals.isSuccess && !isFull && (
          <button type="button" className="life-button life-button--primary" onClick={() => setForm('add')}>
            <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeGoalAdd')}
          </button>
        )}
      />
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {error && <p className="life-error" role="alert">{error}</p>}
      {loading && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {failed && (
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={() => void goals.refetch()}>{t('lifeRetry')}</button>
        </div>
      )}

      {!loading && (
        <>
          <section className="life-section" aria-labelledby="life-goals-title">
            <h2 id="life-goals-title" className="life-section-title">{t('lifeGoalsSection')}</h2>
            {isFull && <p className="life-muted">{t('lifeGoalLimit', { limit: goals.data.limit })}</p>}
            {form === 'add' && formOf()}
            {list.length === 0 && form !== 'add' && <p className="life-muted">{t('lifeGoalsEmpty')}</p>}
            {list.length > 0 && (
              <ul className="life-list">
                {list.map((goal) => {
                  const topic = goalTopic(goal, data.metrics, inputs.data?.logs ?? [], areaName);
                  if (!topic) return null;
                  const progress = data.ready
                    ? goalProgress(goal, { metric: topic.metric, values: data.values.values(), items: goal.logId === null ? [] : data.items.get(goal.logId) }, today)
                    : null;
                  return (
                    <li key={goal.id}>
                      {form === goal.id ? formOf(goal) : (
                        <LifeGoalCard
                          goal={goal}
                          topic={topic}
                          progress={progress}
                          today={today}
                          language={language}
                          onEdit={() => setForm(goal.id)}
                          onDelete={() => setPendingDelete(goal)}
                          t={t}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <LifeHabitsSection habits={habitsOf(metrics)} areas={allAreas} values={data.values} today={today} language={language} onCheck={checkHabit} t={t} />
          <LifeWeekProgram planned={plannedMetrics(metrics)} areas={allAreas} values={data.values} today={today} language={language} t={t} />
        </>
      )}

      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title={t('lifeGoalDeleteTitle')}
        message={pendingDelete ? `${pendingDelete.name ?? topicName(goalTopic(pendingDelete, data.metrics, inputs.data?.logs ?? [], areaName) ?? { areaName: '' })} · ${t('lifeGoalDeleteMessage')}` : ''}
        theme={theme}
        t={t}
      />
    </div>
  );
}

export default LifeGoalsPage;
