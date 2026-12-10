import { buildMockRecords } from "./mockApp.records";
import { buildMockTopWords } from "./mockApp.top-words";

interface StatsEntry {
  id: number;
  date: string;
  index: number;
  content: string;
  tags: string[];
  mood?: number | null;
  feelings?: string[];
  time_of_day?: string | null;
  createdAt?: string;
  importedAt?: string;
  capsule?: { openedAt: string | null };
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * When the writer writes, as the server reads it: a typed time of day as it is, on its date's weekday;
 * without one, the creation time in the writer's time zone (`timeZone`, UTC without it).
 */
export function buildMockWritingTimes(entries: StatsEntry[], timeZone = "UTC") {
  const hours = Array.from({ length: 24 }, () => 0);
  const weekdays = Array.from({ length: 7 }, () => 0);
  const zoned = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", hour: "numeric", weekday: "short" });
  let untimedImports = 0;
  for (const entry of entries) {
    // An imported entry without a time was created at the import, so the server counts it apart
    if (entry.importedAt && !entry.time_of_day) {
      untimedImports++;
      continue;
    }
    if (entry.time_of_day) {
      hours[Number(entry.time_of_day.slice(0, 2))]++;
      weekdays[(new Date(`${entry.date}T00:00:00Z`).getUTCDay() + 6) % 7]++;
      continue;
    }
    // Entries without a creation time were created at noon UTC on their date, as the entry responses say
    const parts = zoned.formatToParts(new Date(entry.createdAt ?? `${entry.date}T12:00:00.000Z`));
    hours[Number(parts.find((part) => part.type === "hour")?.value)]++;
    weekdays[WEEKDAYS.indexOf(parts.find((part) => part.type === "weekday")?.value ?? "")]++;
  }
  return { hours, weekdays, untimedImports };
}

const roundMood = (value: number) => Math.round(value * 10) / 10;

/**
 * The tags on most entries whose mood `matches`, as the server lists them: on two entries or more,
 * most first then by name, at most five. A sealed time capsule keeps no mood or tags there.
 */
function buildMockMoodTags(entries: Array<StatsEntry & { mood: number }>, matches: (mood: number) => boolean) {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    if (!matches(entry.mood) || (entry.capsule && !entry.capsule.openedAt)) continue;
    for (const tag of new Set(entry.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort(([leftTag, left], [rightTag, right]) => right - left || (leftTag < rightTag ? -1 : 1))
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, entries: count }));
}

/** Recorded moods summed up as the server does: by month, by weekday (Monday first), the top feelings, and the tags beside good and low moods. */
export function buildMockMoods(entries: StatsEntry[]) {
  const recorded = entries.filter((entry) => typeof entry.mood === "number") as Array<StatsEntry & { mood: number }>;
  const levels = [0, 0, 0, 0, 0];
  const months = new Map<string, { total: number; entries: number }>();
  const weekdays = Array.from({ length: 7 }, () => ({ total: 0, entries: 0 }));
  for (const entry of recorded) {
    levels[entry.mood - 1]++;
    const month = months.get(entry.date.slice(0, 7)) ?? { total: 0, entries: 0 };
    month.total += entry.mood;
    month.entries++;
    months.set(entry.date.slice(0, 7), month);
    const weekday = weekdays[(new Date(`${entry.date}T00:00:00Z`).getUTCDay() + 6) % 7]!;
    weekday.total += entry.mood;
    weekday.entries++;
  }
  const feelings = new Map<string, number>();
  for (const entry of entries) {
    for (const feeling of entry.feelings ?? []) feelings.set(feeling, (feelings.get(feeling) ?? 0) + 1);
  }
  const total = recorded.reduce((sum, entry) => sum + entry.mood, 0);

  return {
    recordedEntries: recorded.length,
    averageMood: recorded.length > 0 ? roundMood(total / recorded.length) : null,
    levels,
    months: [...months.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([month, value]) => ({ month, average: roundMood(value.total / value.entries), entries: value.entries })),
    weekdays: weekdays.map((value) => ({ average: value.entries > 0 ? roundMood(value.total / value.entries) : null, entries: value.entries })),
    topFeelings: [...feelings.entries()]
      .map(([feeling, count]) => ({ feeling, count }))
      .sort((left, right) => right.count - left.count || left.feeling.localeCompare(right.feeling))
      .slice(0, 10),
    goodMoodTags: buildMockMoodTags(recorded, (mood) => mood >= 4),
    lowMoodTags: buildMockMoodTags(recorded, (mood) => mood <= 2),
  };
}

function buildMockCorrelations(entries: StatsEntry[]) {
  const entryConnections = entries
    .slice(1)
    .map((entry, index) => {
      const target = entries[index];
      const sharedTags = entry.tags.filter((tag) => target.tags.includes(tag));
      return {
        sourceEntryId: entry.id,
        sourceDate: entry.date,
        sourceIndex: entry.index,
        targetEntryId: target.id,
        targetDate: target.date,
        targetIndex: target.index,
        sharedTags,
        score: sharedTags.length > 0 ? 70 : 0,
      };
    })
    .filter((connection) => connection.sharedTags.length > 0)
    .slice(0, 12);

  const tagCounts = new Map<string, number>();
  const pairCounts = new Map<
    string,
    { firstTag: string; secondTag: string; sharedEntries: number }
  >();
  for (const entry of entries) {
    const tags = [...new Set(entry.tags)].sort((a, b) => a.localeCompare(b));
    for (const tag of tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    for (let first = 0; first < tags.length; first += 1) {
      for (let second = first + 1; second < tags.length; second += 1) {
        const key = `${tags[first]}\u0000${tags[second]}`;
        const pair = pairCounts.get(key) ?? {
          firstTag: tags[first],
          secondTag: tags[second],
          sharedEntries: 0,
        };
        pair.sharedEntries += 1;
        pairCounts.set(key, pair);
      }
    }
  }

  const tagConnections = [...pairCounts.values()]
    .map((pair) => ({
      ...pair,
      strength: Math.round(
        (pair.sharedEntries /
          Math.sqrt(
            (tagCounts.get(pair.firstTag) ?? 1) *
              (tagCounts.get(pair.secondTag) ?? 1),
          )) *
          100,
      ),
    }))
    .sort(
      (left, right) =>
        right.strength - left.strength ||
        left.firstTag.localeCompare(right.firstTag),
    )
    .slice(0, 12);

  return {
    analyzedEntries: entries.length,
    entryConnections,
    tagConnections,
  };
}

/** Words in one entry as the server counts them: its text split on whitespace, none for an empty text. */
export function countMockWords(content: string): number {
  const text = content.trim();
  return text ? text.split(/\s+/).length : 0;
}

export function buildStats(entries: StatsEntry[], timeZone: string | undefined, today: string) {
  const thoughtsPerYear: Record<string, number> = {};
  const thoughtsPerMonth: Record<string, number> = {};
  const thoughtsPerDay: Record<string, number> = {};
  // A sealed time capsule keeps no text in the journal, so its words stay out
  const wordsPerDay: Record<string, number> = {};
  const thoughtsPerTag: Record<string, number> = {};
  const tagsPerYear: Record<string, Record<string, number>> = {};
  const tagsPerMonth: Record<string, Record<string, number>> = {};

  for (const entry of entries) {
    const year = entry.date.slice(0, 4);
    const month = entry.date.slice(0, 7);

    thoughtsPerYear[year] = (thoughtsPerYear[year] || 0) + 1;
    thoughtsPerMonth[month] = (thoughtsPerMonth[month] || 0) + 1;
    thoughtsPerDay[entry.date] = (thoughtsPerDay[entry.date] || 0) + 1;
    const sealed = entry.capsule && !entry.capsule.openedAt;
    wordsPerDay[entry.date] = (wordsPerDay[entry.date] || 0) + (sealed ? 0 : countMockWords(entry.content));
    tagsPerYear[year] ||= {};
    tagsPerMonth[month] ||= {};

    for (const tag of entry.tags) {
      thoughtsPerTag[tag] = (thoughtsPerTag[tag] || 0) + 1;
      tagsPerYear[year][tag] = (tagsPerYear[year][tag] || 0) + 1;
      tagsPerMonth[month][tag] = (tagsPerMonth[month][tag] || 0) + 1;
    }
  }

  return {
    totalThoughts: entries.length,
    averageWordsPerEntry:
      entries.length > 0
        ? Math.round(
            entries.reduce(
              (total, entry) => total + entry.content.split(/\s+/).length,
              0,
            ) / entries.length,
          )
        : 0,
    averageReadingTimeMinutes: entries.length > 0 ? 1 : 0,
    uniqueTagsCount: Object.keys(thoughtsPerTag).length,
    thoughtsPerYear,
    thoughtsPerMonth,
    thoughtsPerDay,
    wordsPerDay,
    thoughtsPerTag,
    tagsPerYear,
    tagsPerMonth,
    toneMoodAnalysis: null,
    subjectAnalysis:
      entries.length > 0
        ? {
            subjectBreakdown: thoughtsPerTag,
            analyzedEntries: entries.length,
            summary: "Recent entries focus on reflection, focus, and work.",
          }
        : null,
    correlations: buildMockCorrelations(entries),
    moods: buildMockMoods(entries),
    writingTimes: buildMockWritingTimes(entries, timeZone),
    records: buildMockRecords(entries, timeZone),
    topWords: buildMockTopWords(entries, today),
  };
}
