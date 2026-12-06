import { dailySchedule } from '@/modules/opt-in-email/opt-in-email-schedule';

/** The local hour the check-in reminder arrives at until the writer picks another: early evening, as a day ends. */
export const DEFAULT_CHECK_IN_REMINDER_HOUR = 19;

/** Every local day at the chosen hour, at most one reminder a day, sent only on a day something is due. */
export const CHECK_IN_REMINDER_SCHEDULE = dailySchedule(DEFAULT_CHECK_IN_REMINDER_HOUR);
