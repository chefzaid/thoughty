import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createWritersCalendarService, type WritersCalendarChoice, type WritersCalendarSettings } from '../../services/api';
import { deviceTimeZone, deviceWeekStart, effectiveCalendar, setWritersCalendar } from '../../utils/writersCalendar';
import { WritersCalendarContext, type WritersCalendarState } from './writersCalendarContext';

export const WRITERS_CALENDAR_QUERY_KEY = ['writersCalendar'] as const;

/** The queries holding a reminder's zone (the check-in reminder's is under `life`), read again when it moves. */
const REMINDER_QUERY_ROOTS = ['onThisDayEmail', 'monthlyRecapEmail', 'yearReviewEmail', 'writingReminderEmail', 'diaryWritingReminders', 'memoir', 'life'];

/**
 * Reads again what a change of the calendar in use made stale: everything for a new zone (the writer's day and every
 * reminder's zone), Life tracking alone for a new week start (its weekly values moved).
 */
function readAgain(queryClient: QueryClient, changed: { zone: boolean; weeks: boolean }) {
  if (changed.zone) void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== WRITERS_CALENDAR_QUERY_KEY[0] });
  else if (changed.weeks) void queryClient.invalidateQueries({ queryKey: ['life'] });
}

/**
 * The writer's time zone and week start for the whole app (ADR 0030). It reads what the writer chose; tells the API
 * what this browser reads when that differs from what it last heard (the server needs it for reminders and the
 * check-in's due periods); and keeps the calendar in use where `writersToday` and the week grids read it. When the
 * zone in use changes, every page reads its data again; when the week start does, Life tracking (`readAgain`).
 */
export default function WritersCalendarProvider({ children }: Readonly<{ children: ReactNode }>) {
  const service = useAuthenticatedService(createWritersCalendarService);
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: WRITERS_CALENDAR_QUERY_KEY,
    queryFn: async () => {
      const result = await service.get();
      if (!result.data) throw new Error(result.error ?? 'writersCalendarLoadFailed');
      return result.data;
    },
  });
  const stored = settings.data ?? null;
  const calendar = useMemo(
    () => effectiveCalendar({ timeZone: stored?.timeZone, weekStart: stored?.weekStart }, { timeZone: deviceTimeZone(), weekStart: deviceWeekStart() }),
    [stored?.timeZone, stored?.weekStart],
  );
  // Kept before the pages below render, so the writer's day and weeks are read from it
  setWritersCalendar(calendar);

  const reported = useRef(false);
  useEffect(() => {
    if (!stored || reported.current) return;
    reported.current = true;
    const device = { timeZone: deviceTimeZone(), weekStart: deviceWeekStart() };
    if (!device.timeZone || (device.timeZone === stored.deviceTimeZone && device.weekStart === stored.deviceWeekStart)) return;
    void service.reportDevice({ timeZone: device.timeZone, weekStart: device.weekStart }).then((result) => {
      if (!result.data) return;
      queryClient.setQueryData(WRITERS_CALENDAR_QUERY_KEY, result.data);
      // The pages already read with this browser's calendar; only what the server moved for it is read again
      const zone = result.data.effectiveTimeZone !== stored.effectiveTimeZone;
      const weeks = result.data.effectiveWeekStart !== stored.effectiveWeekStart;
      if (zone || weeks) {
        void queryClient.invalidateQueries({ predicate: (query) => (zone ? REMINDER_QUERY_ROOTS : ['life']).includes(String(query.queryKey[0])) });
      }
    });
  }, [queryClient, service, stored]);

  // The pages first read with this browser's calendar: once the writer's own differs, or later changes, they read again
  const shown = useRef(calendar);
  useEffect(() => {
    const before = shown.current;
    shown.current = calendar;
    readAgain(queryClient, { zone: before.timeZone !== calendar.timeZone, weeks: before.weekStart !== calendar.weekStart });
  }, [calendar, queryClient]);

  const save = useCallback(async (choice: WritersCalendarChoice) => {
    const result = await service.save(choice);
    if (result.data) queryClient.setQueryData<WritersCalendarSettings>(WRITERS_CALENDAR_QUERY_KEY, result.data);
    return result;
  }, [queryClient, service]);

  const loadFailed = settings.isError;
  const value = useMemo((): WritersCalendarState => ({ calendar, settings: stored, loadFailed, save }), [calendar, stored, loadFailed, save]);
  return <WritersCalendarContext.Provider value={value}>{children}</WritersCalendarContext.Provider>;
}
