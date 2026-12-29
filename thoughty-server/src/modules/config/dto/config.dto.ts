import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { WritersDay } from '@/common/validation';
import { COMMENT_POLICIES } from '@/database/entities';

/**
 * Settings are stored as text. The web sends a few of them as numbers or booleans; those become
 * text here, while objects and arrays stay as they are so the string check rejects them.
 */
const ToSettingText = () =>
  Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) => {
    const raw = obj[key];
    return typeof raw === 'number' || typeof raw === 'boolean' ? String(raw) : raw;
  });

export const BOOLEAN_TEXT = ['true', 'false'] as const;
export const LIFE_YEAR_START_MONTHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const;
/** The interface languages and color themes a writer may choose (`language`, `theme`). */
export const APP_LANGUAGES = ['en', 'fr', 'es'] as const;
export const APP_THEMES = ['light', 'dark'] as const;
export type AppLanguage = (typeof APP_LANGUAGES)[number];
export type AppTheme = (typeof APP_THEMES)[number];
export const FONT_FAMILIES = ['system', 'serif', 'modern', 'mono', 'legible'] as const;
/** Named steps rather than numbers, so every value the web shows is one it can draw well. */
export const LINE_SPACINGS = ['normal', 'relaxed', 'loose'] as const;
export const LETTER_SPACINGS = ['normal', 'wide', 'wider'] as const;
export const SMALL_NUMBER = /^\d{1,3}$/;
/** Prompt card ids (`theme-number`), comma-separated, or empty. */
export const PROMPT_CARD_IDS = /^(?:[a-zA-Z]{1,20}-\d{1,3}(?:,[a-zA-Z]{1,20}-\d{1,3})*)?$/;

function SettingText(maxLength: number, description: string, pattern?: RegExp) {
  return applyDecorators(
    // A whole-number setting (fontSize) may also be sent as a number, which is stored as its text.
    pattern === SMALL_NUMBER
      ? ApiPropertyOptional({
        oneOf: [{ type: 'string', maxLength, pattern: pattern.source }, { type: 'integer', minimum: 0, maximum: 999 }],
        description,
      })
      : ApiPropertyOptional({ type: String, maxLength, description, pattern: pattern?.source }),
    IsOptional(),
    ToSettingText(),
    IsString(),
    MaxLength(maxLength),
    ...(pattern ? [Matches(pattern)] : []),
  );
}

function SettingChoice(values: readonly string[], description: string) {
  return applyDecorators(
    // An on/off setting (highContrast) may also be sent as a boolean, which is stored as its text.
    values === BOOLEAN_TEXT
      ? ApiPropertyOptional({ oneOf: [{ type: 'string', enum: [...values] }, { type: 'boolean' }], description })
      : ApiPropertyOptional({ type: String, enum: values, description }),
    IsOptional(),
    ToSettingText(),
    IsIn(values),
  );
}

const MODEL_ID_MAX_LENGTH = 300;
const MODEL_DESCRIPTION = 'OpenRouter model id, or empty for the default';

/**
 * The preferences a user may change through `POST /api/config`. Anything else, such as cloud
 * connection tokens, sync state, export format, or the encrypted OpenRouter key, is written only
 * by its own endpoint, and the global validation pipe rejects it here with 400.
 */
export class UpdateConfigDto {
  @SettingChoice(APP_THEMES, 'Color theme')
  theme?: string;

  @SettingText(200, 'Display name')
  name?: string;

  @SettingText(10_000, 'Profile bio')
  bio?: string;

  @SettingText(320, 'Contact email shown on the profile')
  email?: string;

  @SettingText(10, 'Birthday as YYYY-MM-DD, or empty', /^(\d{4}-\d{2}-\d{2})?$/)
  birthday?: string;

  @SettingText(100, 'Gender')
  gender?: string;

  @SettingText(
    1_000_000,
    'Profile picture as a base64 image data URL or an http(s) URL, or empty',
    /^(data:image\/(?:jpeg|png|gif|webp);base64,[\w+/=]*|https?:\/\/\S+)?$/i,
  )
  avatarUrl?: string;

  @SettingChoice(FONT_FAMILIES, 'Font family; `legible` is Atkinson Hyperlegible, served by the web app itself')
  fontFamily?: string;

  @SettingText(3, 'Font size in pixels', SMALL_NUMBER)
  fontSize?: string;

  @SettingText(7, 'Text color as #rrggbb, or empty for the theme default', /^(#[0-9a-fA-F]{6})?$/)
  fontColor?: string;

  @SettingChoice(LINE_SPACINGS, 'Line spacing of entry text; `normal` keeps each view’s own spacing')
  lineSpacing?: string;

  @SettingChoice(LETTER_SPACINGS, 'Letter spacing of entry text; `normal` keeps the font’s own spacing')
  letterSpacing?: string;

  @SettingChoice(BOOLEAN_TEXT, 'High contrast mode')
  highContrast?: string;

  @SettingText(1000, 'Text-to-speech voice URI, or empty for the default')
  ttsVoiceUri?: string;

  @SettingChoice(APP_LANGUAGES, 'Interface language')
  language?: string;

  @SettingText(3, 'Maximum pinned entries', SMALL_NUMBER)
  maxPinnedEntries?: string;

  @SettingChoice(
    COMMENT_POLICIES,
    'Who may comment on public entries that have no choice of their own: everyone, followers only, or no one',
  )
  defaultCommentPolicy?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Read entry dates aloud')
  readDates?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Show the writing streak card above the journal; shown unless false')
  streakCard?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Quiet mode: hide streaks, badges, karma, likes, counts and goal progress; off unless true')
  quietMode?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Offer a few favorite or gratitude entries to reread after a very low mood; offered unless false')
  comfortReads?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Places on entries: the composer offers a place field (typed, or from the browser\'s location when asked); off unless true')
  entryLocation?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Life tracking: the Life ERP pages (areas of life, their metrics and values) in the menu; off unless true')
  lifeTracking?: string;

  @SettingText(8, 'Life tracking: the currency amounts start with (`€`, `$`, `CHF`), for new amount fields and the templates; their language\'s money when empty', /^\S*$/u)
  lifeCurrency?: string;

  @SettingChoice(LIFE_YEAR_START_MONTHS, 'Life tracking: first month of the year (1 for January through 12 for December) for monthly grids, heatmaps and log matrices; January when left out')
  lifeYearStartMonth?: string;

  @SettingChoice(BOOLEAN_TEXT, 'Simple memoir mode: signing in and the weekly question link open one large question with a record button; off unless true')
  memoirSimpleMode?: string;

  @SettingChoice(BOOLEAN_TEXT, 'First-run onboarding answered or skipped: until true, signing in opens the welcome page that asks what the writer is here for')
  onboardingDone?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterTagModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterWritingModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterChatModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterToneModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterSummaryModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterPromptModel?: string;

  @SettingText(MODEL_ID_MAX_LENGTH, MODEL_DESCRIPTION)
  openRouterBookModel?: string;

  @SettingText(3, 'Maximum tags suggested automatically (0 turns it off)', SMALL_NUMBER)
  autoTagMaxTags?: string;

  @SettingText(500_000, 'Tag colors and descriptions as serialized JSON')
  tagMetadata?: string;

  @SettingText(
    500_000,
    'Custom entry templates as a JSON list of `{ id, name, content, tags, visibility, format }`, checked when saved: ' +
    'a non-blank name of at most 100 characters, an id of 1 to 100 letters, digits, `_` or `-`, `public` or ' +
    '`private`, `plain` or `markdown`',
  )
  entryTemplates?: string;

  @SettingText(
    2000,
    'Prompt cards drawn since their deck was last used up (`theme-number`, comma-separated), so none repeats until then',
    PROMPT_CARD_IDS,
  )
  promptCardsDrawn?: string;

  @SettingChoice(['free', 'plus', 'pro'], 'Subscription plan')
  subscriptionPlan?: string;

  @SettingText(200, 'Payment method label')
  paymentMethodLabel?: string;
}

/** Every key `UpdateConfigDto` accepts; `GET /api/config` returns only these. */
export const USER_CONFIG_KEYS: ReadonlySet<string> = new Set<keyof UpdateConfigDto>([
  'theme',
  'name',
  'bio',
  'email',
  'birthday',
  'gender',
  'avatarUrl',
  'fontFamily',
  'fontSize',
  'fontColor',
  'lineSpacing',
  'letterSpacing',
  'highContrast',
  'ttsVoiceUri',
  'language',
  'maxPinnedEntries',
  'defaultCommentPolicy',
  'readDates',
  'streakCard',
  'quietMode',
  'comfortReads',
  'entryLocation',
  'lifeTracking',
  'lifeCurrency',
  'lifeYearStartMonth',
  'memoirSimpleMode',
  'onboardingDone',
  'openRouterModel',
  'openRouterTagModel',
  'openRouterWritingModel',
  'openRouterChatModel',
  'openRouterToneModel',
  'openRouterSummaryModel',
  'openRouterPromptModel',
  'openRouterBookModel',
  'autoTagMaxTags',
  'tagMetadata',
  'entryTemplates',
  'promptCardsDrawn',
  'subscriptionPlan',
  'paymentMethodLabel',
]);

/** `GET /api/config/download-data`: the writer's day, which names the file. */
export class DownloadDataQueryDto {
  @ApiPropertyOptional({
    example: '2026-10-31',
    format: 'date',
    description: 'The writer’s own day (the UTC day or the one before or after it), which names the file; the server’s UTC day when left out',
  })
  @IsOptional()
  @WritersDay()
  today?: string;
}
