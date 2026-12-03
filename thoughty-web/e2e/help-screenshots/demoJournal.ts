import type { Page } from '@playwright/test';

import { setupMockApp } from '../support/mockApp';
import type { MockEntry, MockTrashedEntry, SetupMockAppOptions } from '../support/mockApp.shared';
import { mockDiary } from '../support/mockApp.diaries';
import { demoHistory } from './demoHistory';

export type DemoLanguage = 'en' | 'fr' | 'es';

/** The day every screenshot is taken on, the writer's today, at a fixed hour (Europe/Paris, the config's zone). */
export const DEMO_TODAY = '2026-05-14';
export const DEMO_NOW = new Date(`${DEMO_TODAY}T10:30:00`);

interface DemoText {
  readonly writer: string;
  readonly diaries: readonly [string, string, string];
  readonly entries: readonly Omit<MockEntry, 'id' | 'index' | 'visibility'>[];
  readonly trashed: Omit<MockEntry, 'id' | 'index' | 'visibility'>;
  readonly revision: string;
}

/**
 * A made-up writer's journal, written in each language rather than translated word for word: three diaries,
 * a few weeks of entries with titles, times, moods, tags and a task list, one entry in the recycle bin and
 * one earlier version of an edited entry. No real person is named.
 */
const TEXT: Record<DemoLanguage, DemoText> = {
  en: {
    writer: 'Robin',
    diaries: ['Personal', 'Travel', 'Garden'],
    entries: [
      {
        date: DEMO_TODAY, title: 'A slow start', time_of_day: '07:40', mood: 4, feelings: ['calm', 'grateful'],
        content: 'Coffee on the balcony before anyone else was up. The swifts are back, loud and happy.\n\n- [x] Water the tomatoes\n- [ ] Call the bike shop',
        tags: ['morning', 'gratitude'], format: 'markdown', diaryId: 1,
      },
      {
        date: '2026-05-13', title: 'Walk by the river', time_of_day: '18:15', mood: 5, feelings: ['happy'],
        content: 'Took the long way home along the river. The light on the water made everything feel lighter.',
        tags: ['walks'], format: 'plain', diaryId: 1,
      },
      {
        date: '2026-05-12', title: 'Planning the coast trip', mood: 4,
        content: 'Three days, two trains, one small backpack. I want to see the lighthouse at sunrise this time.',
        tags: ['plans', 'trip'], format: 'plain', diaryId: 2,
      },
      {
        date: '2026-05-10', title: 'First radishes',
        content: 'Pulled the first radishes today. Small, crisp and very peppery. The peas are climbing the net at last.',
        tags: ['garden', 'harvest'], format: 'plain', diaryId: 3, mood: 5,
      },
      {
        date: '2026-05-08', title: 'A hard day', mood: 2, feelings: ['tired'],
        content: 'Too many meetings and not enough air. Writing it down helps. Tomorrow I will take a proper lunch break.',
        tags: ['work', 'reflection'], format: 'plain', diaryId: 1,
      },
    ],
    trashed: {
      date: '2026-05-05', title: 'Shopping list',
      content: 'Seeds, string, a new watering can.', tags: ['garden'], format: 'plain', diaryId: 3,
    },
    revision: 'Took the long way home along the river.',
  },
  fr: {
    writer: 'Robin',
    diaries: ['Personnel', 'Voyages', 'Jardin'],
    entries: [
      {
        date: DEMO_TODAY, title: 'Un réveil tout doux', time_of_day: '07:40', mood: 4, feelings: ['calme', 'reconnaissant'],
        content: 'Un café sur le balcon avant que tout le monde se lève. Les martinets sont revenus, bruyants et joyeux.\n\n- [x] Arroser les tomates\n- [ ] Appeler le vélociste',
        tags: ['matin', 'gratitude'], format: 'markdown', diaryId: 1,
      },
      {
        date: '2026-05-13', title: 'Balade au bord de la rivière', time_of_day: '18:15', mood: 5, feelings: ['heureux'],
        content: 'Je suis rentré par le chemin de la rivière. La lumière sur l’eau rendait tout plus léger.',
        tags: ['balades'], format: 'plain', diaryId: 1,
      },
      {
        date: '2026-05-12', title: 'Préparer le voyage sur la côte', mood: 4,
        content: 'Trois jours, deux trains, un petit sac à dos. Cette fois, je veux voir le phare au lever du soleil.',
        tags: ['projets', 'voyage'], format: 'plain', diaryId: 2,
      },
      {
        date: '2026-05-10', title: 'Premiers radis',
        content: 'Premiers radis récoltés aujourd’hui. Petits, croquants et bien piquants. Les petits pois grimpent enfin au filet.',
        tags: ['jardin', 'récolte'], format: 'plain', diaryId: 3, mood: 5,
      },
      {
        date: '2026-05-08', title: 'Une journée difficile', mood: 2, feelings: ['fatigué'],
        content: 'Trop de réunions et pas assez d’air. L’écrire m’aide. Demain, je prends une vraie pause déjeuner.',
        tags: ['travail', 'réflexion'], format: 'plain', diaryId: 1,
      },
    ],
    trashed: {
      date: '2026-05-05', title: 'Liste de courses',
      content: 'Des graines, de la ficelle, un nouvel arrosoir.', tags: ['jardin'], format: 'plain', diaryId: 3,
    },
    revision: 'Je suis rentré par le chemin de la rivière.',
  },
  es: {
    writer: 'Robin',
    diaries: ['Personal', 'Viajes', 'Huerto'],
    entries: [
      {
        date: DEMO_TODAY, title: 'Un comienzo tranquilo', time_of_day: '07:40', mood: 4, feelings: ['calma', 'gratitud'],
        content: 'Un café en el balcón antes de que se levantara nadie. Los vencejos han vuelto, ruidosos y felices.\n\n- [x] Regar los tomates\n- [ ] Llamar al taller de bicis',
        tags: ['mañana', 'gratitud'], format: 'markdown', diaryId: 1,
      },
      {
        date: '2026-05-13', title: 'Paseo junto al río', time_of_day: '18:15', mood: 5, feelings: ['alegría'],
        content: 'Volví a casa por el camino largo, junto al río. La luz sobre el agua lo hacía todo más ligero.',
        tags: ['paseos'], format: 'plain', diaryId: 1,
      },
      {
        date: '2026-05-12', title: 'Preparar el viaje a la costa', mood: 4,
        content: 'Tres días, dos trenes, una mochila pequeña. Esta vez quiero ver el faro al amanecer.',
        tags: ['planes', 'viaje'], format: 'plain', diaryId: 2,
      },
      {
        date: '2026-05-10', title: 'Los primeros rábanos',
        content: 'Hoy arranqué los primeros rábanos. Pequeños, crujientes y muy picantes. Los guisantes por fin trepan por la red.',
        tags: ['huerto', 'cosecha'], format: 'plain', diaryId: 3, mood: 5,
      },
      {
        date: '2026-05-08', title: 'Un día difícil', mood: 2, feelings: ['cansancio'],
        content: 'Demasiadas reuniones y poco aire. Escribirlo me ayuda. Mañana me tomaré un descanso de verdad para comer.',
        tags: ['trabajo', 'reflexión'], format: 'plain', diaryId: 1,
      },
    ],
    trashed: {
      date: '2026-05-05', title: 'Lista de la compra',
      content: 'Semillas, cuerda, una regadera nueva.', tags: ['huerto'], format: 'plain', diaryId: 3,
    },
    revision: 'Volví a casa por el camino largo, junto al río.',
  },
};

/** The demo's diary names, in their order, in a language. */
export const demoDiaryName = (language: DemoLanguage, id: number) => TEXT[language].diaries[id - 1]!;

/** The title of the demo's walk by the river (entry 2), the entry the social shots make public. */
export const walkTitle = (language: DemoLanguage) => TEXT[language].entries[1]!.title!;

const DIARY_LOOKS = [
  { icon: '📔', color: '#A855F7' },
  { icon: '🧭', color: '#0EA5E9' },
  { icon: '🌱', color: '#22C55E' },
] as const;

/** What a screenshot asks of the demo journal beyond its few recent entries. */
export interface DemoScope {
  /** The writer's earlier pages too (`demoHistory.ts`), with a writing goal on the first diary. */
  readonly history?: boolean;
}

/** The demo journal's mock app options in a language, light theme, with any options a screenshot adds. */
export function demoOptions(language: DemoLanguage, extra: SetupMockAppOptions = {}, { history = false }: DemoScope = {}): SetupMockAppOptions {
  const text = TEXT[language];
  const recent: MockEntry[] = text.entries.map((entry, index) => ({ ...entry, id: index + 1, index: 1, visibility: 'private' }));
  const past = history ? demoHistory(language, 100, new Set(recent.map((entry) => entry.date))) : null;
  const entries = past ? [...recent, ...past.entries] : recent;
  const goal = (index: number) => (past && index === 0 ? { goalType: 'entries_per_week' as const, goalTarget: 3 } : {});
  const trashed: MockTrashedEntry = {
    ...text.trashed, id: 50, index: 1, visibility: 'private', deletedAt: '2026-05-11T09:12:00.000Z',
  };
  return {
    startAuthenticated: true,
    user: { username: 'robin', email: 'robin@example.com', emailVerified: true },
    config: { theme: 'light', language, name: text.writer, onboardingDone: true },
    diaries: text.diaries.map((name, index) => mockDiary({ id: index + 1, name, ...DIARY_LOOKS[index]!, isDefault: index === 0, ...goal(index) })),
    initialEntries: entries,
    initialTrash: [trashed],
    initialRevisions: {
      2: [{
        id: 1, entryId: 2, content: text.revision, title: entries[1]!.title, tags: entries[1]!.tags, date: entries[1]!.date,
        format: 'plain', visibility: 'private', createdAt: '2026-05-13T16:20:00.000Z',
      }],
    },
    ...(past ? { lifeEras: past.lifeEras, savedSearches: past.savedSearches, people: past.people } : {}),
    ...extra,
    ...(extra.config ? { config: { theme: 'light', language, name: text.writer, onboardingDone: true, ...extra.config } } : {}),
  };
}

/** Opens `path` as the demo writer, on the fixed day, once the app has drawn it. */
export async function openDemo(page: Page, language: DemoLanguage, path: string, extra: SetupMockAppOptions = {}, scope: DemoScope = {}) {
  await page.clock.setFixedTime(DEMO_NOW);
  const mock = await setupMockApp(page, demoOptions(language, extra, scope));
  await page.goto(path);
  return mock;
}
