/** Guided-memoir state for the mock API; the handlers are in mockApp.routes.memoir.ts. */

/** A short guided-memoir catalogue for browser tests, in life order; the real one lives on the server. */
export const MOCK_MEMOIR_CHAPTERS = [
  {
    id: 'childhood',
    title: { en: 'Childhood', fr: 'Enfance', es: 'Infancia' },
    questions: [
      { id: 'childhood-home', text: { en: 'What did the home you grew up in look, sound, and smell like?', fr: 'À quoi ressemblait la maison de votre enfance ?', es: '¿Cómo era la casa donde creciste?' } },
      { id: 'childhood-play', text: { en: 'What games did you play as a child, and who did you play them with?', fr: 'À quels jeux jouiez-vous enfant, et avec qui ?', es: '¿A qué jugabas de niño o de niña, y con quién?' } },
    ],
  },
  {
    id: 'work',
    title: { en: 'Work', fr: 'Travail', es: 'Trabajo' },
    questions: [
      { id: 'work-path', text: { en: 'How did you come to do the work you did for most of your life?', fr: 'Comment avez-vous trouvé votre métier ?', es: '¿Cómo llegaste a tu oficio?' } },
    ],
  },
  {
    id: 'migration',
    title: { en: 'Migration', fr: 'Migration', es: 'Migración' },
    questions: [
      { id: 'migration-first-days', text: { en: 'What do you remember of your first days in the new country?', fr: 'Que vous rappelez-vous de vos premiers jours dans le nouveau pays ?', es: '¿Qué recuerdas de tus primeros días en el nuevo país?' } },
    ],
  },
];

/** The themed chapters a writer adds by choice; the others are every writer's year. */
export const MOCK_MEMOIR_THEME_IDS = ['migration'];

export const MOCK_MEMOIR_QUESTIONS = MOCK_MEMOIR_CHAPTERS.flatMap((chapter) => chapter.questions.map((question) => ({ ...question, chapter })));

/** The chapters of a memoir with the given themes, in life order. */
export function mockMemoirChaptersFor(themes: readonly string[]) {
  return MOCK_MEMOIR_CHAPTERS.filter((chapter) => !MOCK_MEMOIR_THEME_IDS.includes(chapter.id) || themes.includes(chapter.id));
}

export interface MockMemoirProgram {
  diaryId: number | null;
  status: 'active' | 'paused';
  emailEnabled: boolean;
  emailAvailable: boolean;
  deliveryWeekday: number;
  timeZone: string;
  themes: string[];
  currentQuestionId: string | null;
  nextDeliveryAt: string;
  startedAt: string;
}

export interface MockMemoirState {
  program: MockMemoirProgram | null;
  answers: Record<string, { entryId: number; answeredAt: string }>;
  /** Questions set aside with "Not this week": question ID → the writer's day it comes back. */
  snoozed: Record<string, string>;
  lastStartPayload: unknown;
  lastUpdatePayload: unknown;
  lastAnswerPayload: unknown;
  /** Photo stories, oldest first, as `memoir_photo_answers` keeps them. */
  photoAnswers: Array<{ entryId: number; answeredAt: string }>;
  lastPhotoPayload: unknown;
  lastFollowUpsPayload: unknown;
}

export function createMockMemoirState(program: Partial<MockMemoirProgram> | null = null): MockMemoirState {
  return {
    program: program && {
      diaryId: 3,
      status: 'active',
      emailEnabled: true,
      emailAvailable: true,
      deliveryWeekday: 0,
      timeZone: 'Europe/Paris',
      themes: [],
      currentQuestionId: 'childhood-home',
      nextDeliveryAt: '2026-10-25T08:00:00.000Z',
      startedAt: '2026-10-04T15:20:00.000Z',
      ...program,
    },
    answers: {},
    snoozed: {},
    lastStartPayload: null,
    lastUpdatePayload: null,
    lastAnswerPayload: null,
    photoAnswers: [],
    lastPhotoPayload: null,
    lastFollowUpsPayload: null,
  };
}

/**
 * The day "Not this week" brings a question back, as `memoirSnoozeReturnDay` on the server works it out:
 * the local day of the next delivery in the memoir's zone, plus three weeks.
 */
export function mockSnoozeReturnDay(program: MockMemoirProgram): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: program.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(program.nextDeliveryAt));
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + 21)).toISOString().slice(0, 10);
}
