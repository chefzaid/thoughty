import { createContext, useContext } from 'react';

import type { ServiceResult, WritersCalendarChoice, WritersCalendarSettings } from '../../services/api';
import { writersCalendar, type WritersCalendar } from '../../utils/writersCalendar';

export interface WritersCalendarState {
  /** The zone and week start in use: the writer's choice, else this browser's, else Europe/Paris and Monday. */
  readonly calendar: WritersCalendar;
  /** What the API holds for the writer, once read. */
  readonly settings: WritersCalendarSettings | null;
  /** The API could not be read. */
  readonly loadFailed: boolean;
  /** Saves the writer's choice (null follows the device). */
  readonly save: (choice: WritersCalendarChoice) => Promise<ServiceResult<WritersCalendarSettings>>;
}

const outsideTheApp: WritersCalendarState = {
  get calendar() {
    return writersCalendar();
  },
  settings: null,
  loadFailed: false,
  save: async () => ({ data: null, error: 'writersCalendarSaveFailed' }),
};

export const WritersCalendarContext = createContext<WritersCalendarState>(outsideTheApp);

/** The writer's time zone and week start (ADR 0030); a page that draws weeks reads it so it redraws when they change. */
export const useWritersCalendar = (): WritersCalendarState => useContext(WritersCalendarContext);
