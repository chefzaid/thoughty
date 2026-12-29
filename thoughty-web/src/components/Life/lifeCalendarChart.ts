import type { TranslationFunction } from '../../types';
import { monthName, weekdayName } from '../../utils/calendarNames';
import type { Language } from '../../utils/translations';
import { weekdayIndex, weekdaysFrom, type WeekStart } from '../../utils/writersCalendar';
import type { LifeWords } from './lifeCells';
import { chartValueFormat } from './lifeCharts';
import { formatLifeDay } from './lifeDates';
import { heatOf, heatScaleOf, type LifeHeat } from './lifeHeat';
import { hasAverage, type LifeSeries } from './lifeStats';
import { averageText } from './lifeStatsFormat';

const DAY_MS = 86_400_000;
const CALENDAR_DAYS = 364;
const LABELLED_WEEKDAYS = new Set([0, 2, 4]);

export interface LifeCalendarCell {
  readonly day: string;
  readonly label: string;
  readonly value: number | null;
  readonly text: string | null;
  readonly heat: LifeHeat | null;
  readonly inRange: boolean;
}

export interface LifeCalendarRow {
  readonly day: string;
  readonly label: string;
  readonly text: string;
}

/** A 52–53 week daily calendar heatmap for a daily metric, aligned to the writer's week start, with rows for its table. */
export interface LifeCalendarData {
  readonly title: string;
  readonly subtitle: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly weekdayLabels: readonly string[];
  readonly monthLabels: readonly string[];
  readonly weeks: readonly (readonly LifeCalendarCell[])[];
  readonly rows: readonly LifeCalendarRow[];
}

const parseUtcDay = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
const addUtcDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY_MS);
const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

function startOfUtcWeek(date: Date, weekStart: WeekStart): Date {
  return addUtcDays(date, -weekdayIndex(date.getUTCDay(), weekStart));
}

/**
 * Builds a 1-year daily calendar grid for a daily metric. Anchors on `today` when recent values exist within the past
 * year, or on the latest recorded day for historical series so older metrics stay visible. Returns null for non-daily
 * metrics or metrics with no recorded values.
 */
export function metricCalendar(
  series: LifeSeries,
  words: LifeWords,
  today: string,
  weekStart: WeekStart,
  language: Language,
  t: TranslationFunction,
): LifeCalendarData | null {
  const { metric } = series;
  if (!hasAverage(metric) || metric.frequency !== 'day' || series.allTime.count === 0) return null;

  const byDay = new Map<string, number>();
  for (const point of series.points) {
    if (point.value !== null) byDay.set(point.period, point.value);
  }
  const recordedDays = [...byDay.keys()].sort();
  const latestDay = recordedDays.at(-1);
  if (!latestDay) return null;

  const todayDate = parseUtcDay(today);
  const latestDate = parseUtcDay(latestDay);
  const daysSinceLatest = Math.floor((todayDate.getTime() - latestDate.getTime()) / DAY_MS);
  const rangeEnd = latestDay > today || daysSinceLatest > CALENDAR_DAYS ? latestDate : todayDate;
  const rangeStart = addUtcDays(rangeEnd, -CALENDAR_DAYS);
  const gridStart = startOfUtcWeek(rangeStart, weekStart);
  const gridEnd = addUtcDays(startOfUtcWeek(rangeEnd, weekStart), 6);

  const scale = heatScaleOf(metric, [...byDay.values()]);
  const exact = chartValueFormat(metric, words, language, t);
  const formatValue = (value: number) => (Number.isInteger(value) ? exact(value) : averageText(metric, value, words, language, t));

  const weeks: LifeCalendarCell[][] = [];
  const rows: LifeCalendarRow[] = [];

  for (let cursor = gridStart; cursor.getTime() <= gridEnd.getTime(); cursor = addUtcDays(cursor, 7)) {
    const week: LifeCalendarCell[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addUtcDays(cursor, offset);
      const day = isoDay(date);
      const inRange = date >= rangeStart && date <= rangeEnd;
      const value = inRange ? (byDay.get(day) ?? null) : null;
      const text = value === null ? null : formatValue(value);
      const label = formatLifeDay(day, language);
      const heat = value === null ? null : heatOf(metric, scale, value);
      week.push({ day, label, value, text, heat, inRange });
      if (inRange && text !== null) rows.push({ day, label, text });
    }
    weeks.push(week);
  }

  const weekdayLabels = weekdaysFrom(weekStart).map((weekday, row) =>
    (LABELLED_WEEKDAYS.has(row) ? weekdayName(weekday, language, 'short') : ''));

  const monthLabels = weeks.map((week, index) => {
    const firstInRange = week.find((cell) => cell.inRange)?.day ?? week[0]?.day;
    const prevInRange = index > 0 ? (weeks[index - 1]?.find((cell) => cell.inRange)?.day ?? weeks[index - 1]?.[0]?.day) : undefined;
    if (!firstInRange) return '';
    if (prevInRange && prevInRange.slice(0, 7) === firstInRange.slice(0, 7)) return '';
    return monthName(Number(firstInRange.slice(5, 7)), language, 'short');
  });

  const fromLabel = formatLifeDay(isoDay(rangeStart), language);
  const toLabel = formatLifeDay(isoDay(rangeEnd), language);
  const shortMonthYear = new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const subtitle = `${shortMonthYear.format(rangeStart)} – ${shortMonthYear.format(rangeEnd)}`;

  return {
    title: t('lifeChartMetricTitle', { name: metric.name }),
    subtitle,
    fromLabel,
    toLabel,
    weekdayLabels,
    monthLabels,
    weeks,
    rows,
  };
}
