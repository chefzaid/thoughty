import { Link } from 'react-router-dom';

import { pluralPhrase } from '../../utils/pluralPhrase';

import type { LifeWidget } from '../../services/api';
import { getLifeAreaPath, getLifeGoalsPath } from '../../types/navigation';
import { monthPeriod, shiftMonth } from './lifePeriods';
import type { LifeChartData } from './lifeCharts';
import LifeGoalCard from './LifeGoalCard';
import { goalProgress } from './lifeGoals';
import { goalTopic } from './lifeGoalText';
import { habitsOf } from './lifeHabits';
import { LifeHabitList } from './LifeHabitsSection';
import { itemDaysText, LIFE_LOG_STATUS_KEYS } from './lifeLogs';
import { shortMonthText } from './lifeStatsFormat';
import LifeTrendChart from './LifeTrendChart';
import type { LifeWidgetContext } from './lifeWidgetContext';
import { latestItems } from './lifeWidgets';

interface WidgetProps {
  readonly widget: LifeWidget;
  readonly titleId: string;
  readonly context: LifeWidgetContext;
}

/** The months the journal's widgets draw: the last twelve, up to the writer's own. */
const JOURNAL_MONTHS = 12;
const MOOD_LEVELS = [1, 2, 3, 4, 5];

function Muted({ text }: Readonly<{ text: string }>) {
  return <p className="life-muted">{text}</p>;
}

/** The last twelve months up to the writer's day, oldest first (`YYYY-MM`). */
function lastMonths(today: string): string[] {
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  return Array.from({ length: JOURNAL_MONTHS }, (_, index) => {
    const shifted = shiftMonth(year, month, index - JOURNAL_MONTHS + 1);
    return monthPeriod(shifted.year, shifted.month);
  });
}

/** A log's latest items done or under way, each with its status and days. */
export function LogWidget({ widget, context }: Omit<WidgetProps, 'titleId'>) {
  const { language, t } = context;
  const log = context.logs.find((each) => each.id === widget.logId);
  if (!log) return <Muted text={t('lifeWidgetGone')} />;
  const items = context.items.get(log.id);
  if (!items) return <Muted text={t('lifeLoading')} />;
  const latest = latestItems(items);
  return (
    <>
      {latest.length === 0 ? <Muted text={t('lifeWidgetLogEmpty')} /> : (
        <ul className="life-widget-items">
          {latest.map((item) => (
            <li key={item.id}>
              <span className="privacy-text">{item.title}</span>
              <span className="life-muted">{[t(LIFE_LOG_STATUS_KEYS[item.status]), itemDaysText(item, language)].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      )}
      <Link className="life-link" to={getLifeAreaPath(log.areaId)}>{t('lifeWidgetOpenLog', { name: log.name })}</Link>
    </>
  );
}

/** The goals with where each stands; quiet mode keeps them in words, as the goals page does. */
export function GoalsWidget({ context }: Omit<WidgetProps, 'widget' | 'titleId'>) {
  const { goals, goalsData, today, language, t } = context;
  const areaName = (areaId: number) => context.areas.find((area) => area.id === areaId)?.name ?? '';
  if (!goals) return <Muted text={t('lifeLoading')} />;
  return (
    <>
      {goals.length === 0 ? <Muted text={t('lifeGoalsStatsEmpty')} /> : (
        <ul className="life-list">
          {goals.map((goal) => {
            const topic = goalTopic(goal, context.metrics, context.logs, areaName);
            if (!topic) return null;
            const progress = goalsData.ready
              ? goalProgress(goal, { metric: topic.metric, values: goalsData.values.values(), items: goal.logId === null ? [] : goalsData.items.get(goal.logId) }, today)
              : null;
            return <li key={goal.id}><LifeGoalCard goal={goal} topic={topic} progress={progress} today={today} language={language} level={4} t={t} /></li>;
          })}
        </ul>
      )}
      <Link className="life-link" to={getLifeGoalsPath()}>{t('lifeGoalsStatsOpen')}</Link>
    </>
  );
}

/** The habits to check off, with their streaks (left out in quiet mode). */
export function HabitsWidget({ context }: Omit<WidgetProps, 'widget' | 'titleId'>) {
  const { t } = context;
  if (!context.valuesReady) return <Muted text={t('lifeLoading')} />;
  const habits = habitsOf(context.metrics.filter((metric) => context.areas.some((area) => area.id === metric.areaId && !area.archived)));
  return (
    <LifeHabitList
      habits={habits}
      areas={context.areas}
      values={context.values}
      today={context.today}
      language={context.language}
      onCheck={context.onCheck}
      level={4}
      t={t}
    />
  );
}

/** The journal's entries month by month over the last year, as bars; quiet mode leaves the counts out, as Stats does. */
export function ActivityWidget({ titleId, context }: Omit<WidgetProps, 'widget'>) {
  const { stats, language, quiet, t } = context;
  if (quiet) return <Muted text={t('lifeWidgetQuiet')} />;
  if (!stats) return <Muted text={context.statsFailed ? t('statsLoadError') : t('lifeLoading')} />;
  const months = lastMonths(context.today);
  const counts = months.map((month) => stats.thoughtsPerMonth[month] ?? 0);
  const high = Math.max(1, ...counts);
  const format = new Intl.NumberFormat(language);
  const data: LifeChartData = {
    title: t('lifeWidget_activity'),
    periodHeader: t('lifeChartPeriod'),
    periods: months.map((month) => shortMonthText(month, language)),
    ticks: months.flatMap((month, index) => (index % 3 === 0 ? [{ index, label: shortMonthText(month, language) }] : [])),
    series: [{ key: 'entries', name: t('lifeWidgetEntries'), values: counts }],
    scale: { low: 0, high },
    levels: [0, Math.round(high / 2), high],
    format: (value) => format.format(value),
    formatLevel: (value) => format.format(value),
  };
  return <LifeTrendChart data={data} kind="bar" labelledBy={titleId} t={t} />;
}

/** The journal's average mood month by month over the last year, from very low (1) to very good (5). */
export function MoodsWidget({ titleId, context }: Omit<WidgetProps, 'widget'>) {
  const { stats, language, t } = context;
  if (!stats) return <Muted text={context.statsFailed ? t('statsLoadError') : t('lifeLoading')} />;
  const months = lastMonths(context.today);
  const averages = new Map(stats.moods.months.map((month) => [month.month, month.average]));
  const values = months.map((month) => averages.get(month) ?? null);
  if (values.every((value) => value === null)) return <Muted text={t('lifeWidgetMoodsEmpty')} />;
  const decimal = new Intl.NumberFormat(language, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const data: LifeChartData = {
    title: t('lifeWidget_moods'),
    periodHeader: t('lifeChartPeriod'),
    periods: months.map((month) => shortMonthText(month, language)),
    ticks: months.flatMap((month, index) => (index % 3 === 0 ? [{ index, label: shortMonthText(month, language) }] : [])),
    series: [{ key: 'mood', name: t('lifeWidgetAverageMood'), values }],
    scale: { low: 1, high: 5 },
    levels: MOOD_LEVELS,
    format: (value) => `${decimal.format(value)} · ${t(`moodLevel${Math.round(value)}`)}`,
    formatLevel: (value) => String(value),
  };
  return <LifeTrendChart data={data} labelledBy={titleId} t={t} />;
}

/** How many tags the tags widget names at most. */
const TOP_TAGS = 8;

/**
 * The journal's most used tags over the last twelve months, each with how many entries carry it and a bar to compare;
 * their names alone in quiet mode. Tags follow the privacy blur.
 */
export function TagsWidget({ context }: Omit<WidgetProps, 'widget' | 'titleId'>) {
  const { stats, language, quiet, t } = context;
  if (!stats) return <Muted text={context.statsFailed ? t('statsLoadError') : t('lifeLoading')} />;
  const totals = new Map<string, number>();
  for (const month of lastMonths(context.today)) {
    for (const [tag, count] of Object.entries(stats.tagsPerMonth[month] ?? {})) totals.set(tag, (totals.get(tag) ?? 0) + count);
  }
  const top = [...totals].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0])).slice(0, TOP_TAGS);
  if (top.length === 0) return <Muted text={t('lifeWidgetTagsEmpty')} />;
  const high = top[0]![1];
  const format = new Intl.NumberFormat(language);
  return (
    <ul className="life-widget-tags">
      {top.map(([tag, count]) => (
        <li key={tag}>
          <span className="life-widget-tag privacy-text">#{tag}</span>
          {!quiet && (
            <>
              <span className="life-widget-tag-bar" aria-hidden="true" style={{ width: `${(count / high) * 100}%` }} />
              <span className="life-widget-tag-count">{pluralPhrase(t, 'lifeWidgetTagEntries', count, language, { count: format.format(count) })}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
