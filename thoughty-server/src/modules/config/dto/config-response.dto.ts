import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { BOOLEAN_TEXT, SMALL_NUMBER, UpdateConfigDto } from './config.dto';

const NumberText = (description: string) => ApiPropertyOptional({ type: String, pattern: SMALL_NUMBER.source, description });
const BooleanText = (description: string) => ApiPropertyOptional({ type: String, enum: BOOLEAN_TEXT, description });

/**
 * The preferences `GET /api/config` answers: the keys `POST /api/config` accepts, each as text
 * (numbers and true/false included), with defaults for the ones never saved. The number and on/off
 * settings `POST` also takes as JSON numbers and booleans are documented here as the text they are stored as.
 */
export class UserConfigDto extends OmitType(UpdateConfigDto, [
  'fontSize',
  'maxPinnedEntries',
  'autoTagMaxTags',
  'highContrast',
  'readDates',
  'streakCard',
  'quietMode',
  'comfortReads',
  'entryLocation',
  'lifeTracking',
  'memoirSimpleMode',
  'onboardingDone',
] as const) {
  @NumberText('Font size in pixels')
  fontSize?: string;

  @NumberText('Maximum pinned entries')
  maxPinnedEntries?: string;

  @NumberText('Maximum tags suggested automatically (0 turns it off)')
  autoTagMaxTags?: string;

  @BooleanText('High contrast mode')
  highContrast?: string;

  @BooleanText('Read entry dates aloud')
  readDates?: string;

  @BooleanText('Show the writing streak card above the journal; shown unless false')
  streakCard?: string;

  @BooleanText('Quiet mode: hide streaks, badges, karma, likes, counts and goal progress; off unless true')
  quietMode?: string;

  @BooleanText('Offer a few favorite or gratitude entries to reread after a very low mood; offered unless false')
  comfortReads?: string;

  @BooleanText('Places on entries: the composer offers a place field (typed, or from the browser\'s location when asked); off unless true')
  entryLocation?: string;

  @BooleanText('Life tracking: the Life ERP pages (areas of life, their metrics and values) in the menu; off unless true')
  lifeTracking?: string;

  @BooleanText('Simple memoir mode: signing in and the weekly question link open one large question with a record button; off unless true')
  memoirSimpleMode?: string;

  @BooleanText('First-run onboarding answered or skipped: until true, signing in opens the welcome page that asks what the writer is here for; false until saved (accounts that existed before the welcome page were marked true)')
  onboardingDone?: string;
}

/** The runtime feature flags by name: `ai`, `bookConverter`, `cloudSync`, `lifeErp`, `publicSharing`, `sharedDiaries`, and any the provider adds; a missing one is on. */
export const FEATURE_FLAGS_SCHEMA = {
  type: 'object',
  additionalProperties: { type: 'boolean' },
  example: { ai: true, bookConverter: true, cloudSync: true, lifeErp: true, publicSharing: true, sharedDiaries: true },
};
