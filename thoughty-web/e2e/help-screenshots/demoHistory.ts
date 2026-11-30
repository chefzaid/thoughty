import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';
import type { MockLifeEra } from '../support/mockApp.routes.life-eras';
import type { MockSavedSearch } from '../support/mockApp.routes.saved-searches';

import type { DemoLanguage } from './demoJournal';

type DemoEntry = Omit<MockEntry, 'id' | 'index' | 'visibility'>;

interface FillerLine {
  readonly title: string;
  readonly content: string;
  readonly tags: readonly string[];
  readonly mood: number;
  readonly diaryId?: number;
}

interface HistoryText {
  readonly entries: readonly DemoEntry[];
  /** Short everyday entries spread over the year before the demo month, for the stats. */
  readonly filler: readonly FillerLine[];
  readonly capsule: DemoEntry;
  readonly sealed: DemoEntry;
  readonly eras: readonly [string, string, string];
  readonly eraNote: string;
  readonly searches: readonly [string, string, string];
}

/**
 * The demo writer's earlier pages, for the screenshots of search, memories and stats: a year and a half of
 * entries with moods, feelings, tags and times (the first page on 14 May 2024, so On this day finds it and the
 * page of 14 May 2025), a time capsule written a year ago that opened yesterday, one still sealed, an entry to
 * reread today, a friend whose birthday is today, three life eras and three saved searches. Written in each
 * language; no real person is named.
 */
const TEXT: Record<DemoLanguage, HistoryText> = {
  en: {
    entries: [
      { date: '2026-05-06', title: 'Seed swap at the library', time_of_day: '17:30', mood: 4, feelings: ['curious'], content: 'Came home with beans from a neighbour and squash seeds from a man who has grown them for forty years. The garden will be a little more shared this year.', tags: ['garden', 'friends'], format: 'plain', diaryId: 3 },
      { date: '2026-05-03', title: 'Sunday with Sam', time_of_day: '19:05', mood: 5, feelings: ['happy', 'loved'], content: 'Long lunch with @Sam, then a walk up to the old fort. We talked about the garden, the coast trip and nothing at all. A good day.', tags: ['friends', 'walks'], format: 'plain', diaryId: 1, is_favorite: true },
      { date: '2026-05-01', title: 'May Day market', time_of_day: '11:20', mood: 4, content: 'Lily of the valley everywhere. Bought a small bunch and a tray of basil seedlings.', tags: ['weekend', 'garden'], format: 'plain', diaryId: 1 },
      { date: '2026-04-27', title: 'Rain all day', time_of_day: '21:15', mood: 3, feelings: ['calm'], content: 'Stayed in, read most of a novel and made soup. The garden needed the rain more than I needed the sun.', tags: ['reading', 'home'], format: 'plain', diaryId: 1 },
      { date: '2026-04-20', title: 'Lighthouse at dawn', time_of_day: '06:10', mood: 5, feelings: ['grateful'], content: 'Got up at five to see the lighthouse at sunrise. Worth every yawn. The sea was pink, then silver.', tags: ['trip', 'gratitude'], format: 'plain', diaryId: 2, is_favorite: true },
      { date: '2026-04-12', title: 'Tired but proud', time_of_day: '22:40', mood: 3, feelings: ['tired', 'proud'], content: 'The project went out today. I am exhausted, but it is done, and done well.', tags: ['work'], format: 'plain', diaryId: 1 },
      { date: '2026-03-21', title: 'First warm evening', time_of_day: '20:30', mood: 5, feelings: ['happy'], content: 'Ate outside for the first time this year. The blackbird sang until dark.', tags: ['walks', 'gratitude'], format: 'plain', diaryId: 1 },
      { date: '2026-03-09', title: 'A difficult conversation', time_of_day: '21:50', mood: 2, feelings: ['anxious'], content: 'Told my manager the deadline is not realistic. It went better than I feared, but my hands were shaking.', tags: ['work', 'reflection'], format: 'plain', diaryId: 1 },
      { date: '2026-02-14', title: 'Pancakes and an old film', time_of_day: '20:00', mood: 4, feelings: ['content'], content: 'Pancakes for dinner and a black and white film under a blanket. Simple and perfect.', tags: ['home', 'family'], format: 'plain', diaryId: 1, is_favorite: true, rereadOn: '2026-05-14' },
      { date: '2026-01-01', title: 'Small hopes for the year', time_of_day: '10:15', mood: 4, feelings: ['hopeful'], content: 'No big resolutions. More walks, more letters, more of the garden. Write a little most days.', tags: ['plans', 'reflection'], format: 'plain', diaryId: 1, is_favorite: true },
      { date: '2025-12-24', title: 'Christmas Eve at home', time_of_day: '23:10', mood: 5, feelings: ['grateful', 'loved'], content: 'Everyone around the table, too much food and Grandpa telling the same story as every year. I would not change a thing.', tags: ['family', 'gratitude'], format: 'plain', diaryId: 1, is_favorite: true },
      { date: '2025-10-18', title: 'Autumn walk in the forest', time_of_day: '16:45', mood: 4, content: 'Mushrooms everywhere and the beeches turning gold. Came back with muddy boots and a clear head.', tags: ['walks'], format: 'plain', diaryId: 1 },
      { date: '2025-08-09', title: 'Swimming in the lake', time_of_day: '18:20', mood: 5, feelings: ['joyful'], content: 'Cold water, warm stones, a sandwich that tasted like the best meal of my life.', tags: ['trip'], format: 'plain', diaryId: 2, is_favorite: true },
      { date: '2025-05-14', title: 'Repotting the lemon tree', time_of_day: '18:00', mood: 4, content: 'Gave the lemon tree a bigger pot at last. Three new flowers by the evening, as if it said thank you.', tags: ['garden'], format: 'plain', diaryId: 3 },
      { date: '2024-05-14', title: 'The first page', time_of_day: '21:30', mood: 4, feelings: ['hopeful'], content: 'Starting a journal today. I want to notice the small things more, and remember them.', tags: ['reflection'], format: 'plain', diaryId: 1 },
    ],
    filler: [
      { title: 'Morning pages', content: 'Ten minutes of writing before work. Nothing big, just clearing my head.', tags: ['morning'], mood: 4 },
      { title: 'Evening walk', content: 'A short loop around the block after dinner. Quiet streets and cool air.', tags: ['walks'], mood: 4 },
      { title: 'Busy week', content: 'A lot at work, but the project is moving. One thing at a time.', tags: ['work'], mood: 3 },
      { title: 'In the garden', content: 'Weeded the beds and watered everything. The soil smelled wonderful.', tags: ['garden'], mood: 5, diaryId: 3 },
      { title: 'On the bus', content: 'Read two chapters on the way home and missed my stop.', tags: ['reading'], mood: 4 },
      { title: 'Three good things', content: 'Warm bread, a kind message from a friend and a long call with Mum.', tags: ['small joys'], mood: 5 },
      { title: 'A slow day', content: 'Slept badly and felt slow all day. An early night tonight.', tags: ['reflection'], mood: 2 },
      { title: 'New soup', content: 'Tried a new soup. Too much pepper, but I will make it again.', tags: ['home'], mood: 4 },
      { title: 'Ordinary Saturday', content: 'Market, laundry and a nap. A good, ordinary Saturday.', tags: ['weekend'], mood: 4 },
      { title: 'Trip ideas', content: 'Looked at trains to the mountains. Saving the dates for later.', tags: ['plans', 'trip'], mood: 4, diaryId: 2 },
      { title: 'Grey and cold', content: 'Dark at five again. Lit a candle and wrote letters instead of going out.', tags: ['home', 'reflection'], mood: 3 },
      { title: 'Deadline', content: 'Long day and a longer evening at the desk. Glad it is Friday tomorrow.', tags: ['work'], mood: 2 },
    ],
    capsule: {
      date: '2025-05-13', title: 'Letter to my future self', time_of_day: '21:00', mood: 4,
      content: 'Dear future me, right now the garden is mostly mud and plans. I hope the beans came up, that you still walk by the river, and that you remember how hopeful this spring felt.',
      tags: ['letters'], format: 'plain', diaryId: 1,
    },
    sealed: {
      date: '2026-05-11', content: 'A letter to open next spring.', title: 'To open next year', tags: ['letters'], format: 'plain', diaryId: 1,
    },
    eras: ['University', 'The Lyon years', 'The garden years'],
    eraNote: 'Since we moved into the house with the vegetable patch.',
    searches: ['Good days outside', 'Garden diary', 'Hard days'],
  },
  fr: {
    entries: [
      { date: '2026-05-06', title: 'Troc de graines à la médiathèque', time_of_day: '17:30', mood: 4, feelings: ['curiosité'], content: 'Rentré avec des haricots d’une voisine et des graines de courge d’un monsieur qui les cultive depuis quarante ans. Le jardin sera un peu plus partagé cette année.', tags: ['jardin', 'amis'], format: 'plain', diaryId: 3 },
      { date: '2026-05-03', title: 'Dimanche avec Sam', time_of_day: '19:05', mood: 5, feelings: ['joie', 'amour'], content: 'Long déjeuner avec @Sam, puis une marche jusqu’au vieux fort. On a parlé du jardin, du voyage sur la côte et de tout et de rien. Une belle journée.', tags: ['amis', 'balades'], format: 'plain', diaryId: 1, is_favorite: true },
      { date: '2026-05-01', title: 'Le marché du 1er mai', time_of_day: '11:20', mood: 4, content: 'Du muguet partout. J’ai pris un petit bouquet et une barquette de plants de basilic.', tags: ['week-end', 'jardin'], format: 'plain', diaryId: 1 },
      { date: '2026-04-27', title: 'Pluie toute la journée', time_of_day: '21:15', mood: 3, feelings: ['calme'], content: 'Resté à la maison, lu presque tout un roman et fait une soupe. Le jardin avait plus besoin de pluie que moi de soleil.', tags: ['lecture', 'maison'], format: 'plain', diaryId: 1 },
      { date: '2026-04-20', title: 'Le phare à l’aube', time_of_day: '06:10', mood: 5, feelings: ['gratitude'], content: 'Levé à cinq heures pour voir le phare au lever du soleil. Chaque bâillement en valait la peine. La mer était rose, puis argentée.', tags: ['voyage', 'gratitude'], format: 'plain', diaryId: 2, is_favorite: true },
      { date: '2026-04-12', title: 'Fatigué mais fier', time_of_day: '22:40', mood: 3, feelings: ['fatigué', 'fierté'], content: 'Le projet est parti aujourd’hui. Je suis épuisé, mais c’est fait, et bien fait.', tags: ['travail'], format: 'plain', diaryId: 1 },
      { date: '2026-03-21', title: 'Première soirée douce', time_of_day: '20:30', mood: 5, feelings: ['joie'], content: 'Dîné dehors pour la première fois de l’année. Le merle a chanté jusqu’à la nuit.', tags: ['balades', 'gratitude'], format: 'plain', diaryId: 1 },
      { date: '2026-03-09', title: 'Une conversation difficile', time_of_day: '21:50', mood: 2, feelings: ['anxiété'], content: 'J’ai dit à ma responsable que l’échéance n’était pas réaliste. Ça s’est mieux passé que prévu, mais j’avais les mains qui tremblaient.', tags: ['travail', 'réflexion'], format: 'plain', diaryId: 1 },
      { date: '2026-02-14', title: 'Crêpes et vieux film', time_of_day: '20:00', mood: 4, feelings: ['contentement'], content: 'Des crêpes au dîner et un film en noir et blanc sous une couverture. Simple et parfait.', tags: ['maison', 'famille'], format: 'plain', diaryId: 1, is_favorite: true, rereadOn: '2026-05-14' },
      { date: '2026-01-01', title: 'Petits espoirs pour l’année', time_of_day: '10:15', mood: 4, feelings: ['espoir'], content: 'Pas de grandes résolutions. Plus de balades, plus de lettres, plus de jardin. Écrire un peu presque tous les jours.', tags: ['projets', 'réflexion'], format: 'plain', diaryId: 1, is_favorite: true },
      { date: '2025-12-24', title: 'Réveillon à la maison', time_of_day: '23:10', mood: 5, feelings: ['gratitude', 'amour'], content: 'Tout le monde autour de la table, beaucoup trop à manger et Papi qui raconte la même histoire que chaque année. Je ne changerais rien.', tags: ['famille', 'gratitude'], format: 'plain', diaryId: 1, is_favorite: true },
      { date: '2025-10-18', title: 'Balade d’automne en forêt', time_of_day: '16:45', mood: 4, content: 'Des champignons partout et les hêtres qui dorent. Rentré avec les bottes pleines de boue et la tête claire.', tags: ['balades'], format: 'plain', diaryId: 1 },
      { date: '2025-08-09', title: 'Baignade au lac', time_of_day: '18:20', mood: 5, feelings: ['joie'], content: 'L’eau froide, les pierres chaudes, un sandwich qui avait le goût du meilleur repas de ma vie.', tags: ['voyage'], format: 'plain', diaryId: 2, is_favorite: true },
      { date: '2025-05-14', title: 'Rempoter le citronnier', time_of_day: '18:00', mood: 4, content: 'Enfin un plus grand pot pour le citronnier. Trois nouvelles fleurs le soir même, comme un merci.', tags: ['jardin'], format: 'plain', diaryId: 3 },
      { date: '2024-05-14', title: 'La première page', time_of_day: '21:30', mood: 4, feelings: ['espoir'], content: 'Je commence un journal aujourd’hui. Je veux remarquer davantage les petites choses, et m’en souvenir.', tags: ['réflexion'], format: 'plain', diaryId: 1 },
    ],
    filler: [
      { title: 'Pages du matin', content: 'Dix minutes d’écriture avant le travail. Rien de grand, juste me vider la tête.', tags: ['matin'], mood: 4 },
      { title: 'Balade du soir', content: 'Un petit tour du quartier après le dîner. Rues calmes et air frais.', tags: ['balades'], mood: 4 },
      { title: 'Semaine chargée', content: 'Beaucoup de travail, mais le projet avance. Une chose après l’autre.', tags: ['travail'], mood: 3 },
      { title: 'Au jardin', content: 'Désherbé les planches et tout arrosé. La terre sentait bon.', tags: ['jardin'], mood: 5, diaryId: 3 },
      { title: 'Dans le bus', content: 'Lu deux chapitres en rentrant et raté mon arrêt.', tags: ['lecture'], mood: 4 },
      { title: 'Trois bonnes choses', content: 'Du pain chaud, un gentil message d’un ami et un long appel avec Maman.', tags: ['petits bonheurs'], mood: 5 },
      { title: 'Une journée lente', content: 'Mal dormi et lent toute la journée. Au lit tôt ce soir.', tags: ['réflexion'], mood: 2 },
      { title: 'Nouvelle soupe', content: 'Essayé une nouvelle soupe. Trop poivrée, mais j’en referai.', tags: ['maison'], mood: 4 },
      { title: 'Un samedi ordinaire', content: 'Marché, lessive et sieste. Un bon samedi ordinaire.', tags: ['week-end'], mood: 4 },
      { title: 'Idées de voyage', content: 'Regardé les trains pour la montagne. Je garde les dates pour plus tard.', tags: ['projets', 'voyage'], mood: 4, diaryId: 2 },
      { title: 'Gris et froid', content: 'Nuit à cinq heures, encore. Allumé une bougie et écrit des lettres au lieu de sortir.', tags: ['maison', 'réflexion'], mood: 3 },
      { title: 'Échéance', content: 'Longue journée et soirée plus longue encore au bureau. Vivement vendredi.', tags: ['travail'], mood: 2 },
    ],
    capsule: {
      date: '2025-05-13', title: 'Lettre à mon moi futur', time_of_day: '21:00', mood: 4,
      content: 'Cher moi du futur, en ce moment le jardin n’est que boue et projets. J’espère que les haricots ont levé, que tu marches encore au bord de la rivière, et que tu te souviens de l’espoir de ce printemps.',
      tags: ['lettres'], format: 'plain', diaryId: 1,
    },
    sealed: {
      date: '2026-05-11', content: 'Une lettre à ouvrir au printemps prochain.', title: 'À ouvrir l’an prochain', tags: ['lettres'], format: 'plain', diaryId: 1,
    },
    eras: ['Les études', 'Les années lyonnaises', 'Les années jardin'],
    eraNote: 'Depuis que nous avons emménagé dans la maison avec le potager.',
    searches: ['Belles journées dehors', 'Journal du jardin', 'Jours difficiles'],
  },
};

/** The filler lines a season favours: the garden and walks in summer, the desk and the dark in winter. */
const SEASON_LINES: Record<'summer' | 'autumn' | 'winter' | 'spring', readonly number[]> = {
  summer: [1, 3, 3, 5, 8, 9, 0, 4],
  autumn: [0, 1, 2, 4, 7, 9, 10, 6],
  winter: [2, 4, 6, 7, 10, 11, 10, 5],
  spring: [0, 1, 3, 5, 8, 2, 4, 3],
};
const FILLER_TIMES = ['21:10', '07:30', '21:40', '12:15', '20:50', '22:05', '07:45'] as const;
const FILLER_FROM = Date.UTC(2025, 4, 17);
const FILLER_TO = Date.UTC(2026, 3, 30);
const DAY_MS = 86_400_000;

function seasonOf(month: number): keyof typeof SEASON_LINES {
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  if (month === 12 || month <= 2) return 'winter';
  return 'spring';
}

/** A few short entries most weeks, on days picked by a fixed sequence, so every run writes the same year. */
function fillerEntries(language: DemoLanguage, taken: ReadonlySet<string>): DemoEntry[] {
  const lines = TEXT[language].filler;
  const entries: DemoEntry[] = [];
  let seed = 7;
  for (let time = FILLER_FROM; time <= FILLER_TO; time += DAY_MS) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const date = new Date(time).toISOString().slice(0, 10);
    // The high bits: the low ones of this generator repeat in short cycles
    const draw = Math.floor(seed / 65536);
    if (draw % 100 >= 34 || taken.has(date)) continue;
    const season = SEASON_LINES[seasonOf(Number(date.slice(5, 7)))];
    // Now and then a second page the same day, so the activity map has its shades
    const count = draw % 100 < 9 ? 2 : 1;
    for (let page = 0; page < count; page += 1) {
      const line = lines[season[Math.floor(draw / 100 + page * 3) % season.length]!]!;
      entries.push({
        date, title: line.title, content: line.content, tags: [...line.tags], mood: line.mood,
        time_of_day: FILLER_TIMES[entries.length % FILLER_TIMES.length], format: 'plain', diaryId: line.diaryId ?? 1,
      });
    }
  }
  return entries;
}

const era = (id: number, name: string, startDate: string, endDate: string | null, emoji: string, note: string | null = null): MockLifeEra => ({
  id, name, startDate, endDate, emoji, color: null, note, createdAt: '2026-01-10T09:00:00.000Z', updatedAt: '2026-01-10T09:00:00.000Z',
});

const savedSearch = (id: number, name: string, diaryId: number | null, filters: Partial<MockSavedSearch['filters']>): MockSavedSearch => ({
  id, name, diaryId,
  filters: {
    search: '', searchMode: 'keyword', sort: 'relevance', tags: [], date: null, visibility: 'all', archiveStatus: 'active',
    favorites: false, mood: '', eraId: null, personId: null, ...filters,
  },
  createdAt: '2026-03-01T09:00:00.000Z', updatedAt: '2026-03-01T09:00:00.000Z',
});

/**
 * The history's mock app options, given the ids the demo's own entries leave free (`firstId` on): its entries,
 * the capsule opened yesterday and the one still sealed, the diaries' writing goal, eras, saved searches and Sam.
 */
export function demoHistory(language: DemoLanguage, firstId: number, takenDates: ReadonlySet<string>): Pick<
  SetupMockAppOptions, 'lifeEras' | 'savedSearches' | 'people'
> & { readonly entries: MockEntry[] } {
  const text = TEXT[language];
  const written = [...text.entries, ...fillerEntries(language, new Set([...takenDates, ...text.entries.map((entry) => entry.date)]))];
  // The mock opens capsules on its own clock (the machine's), so "opened" is just before the run, a year after it was sealed
  const capsule: DemoEntry = {
    ...text.capsule,
    capsule: { sealedAt: '2025-05-13T19:00:00.000Z', openAt: '2026-05-13T07:00:00.000Z', openedAt: new Date(Date.now() - 3_600_000).toISOString() },
  };
  const sealed: DemoEntry = { ...text.sealed, capsule: { sealedAt: '2026-05-11T19:30:00.000Z', openAt: '2027-05-11T07:00:00.000Z', openedAt: null } };
  const perDay = new Map<string, number>();
  const entries = [...written, capsule, sealed].map((entry, index): MockEntry => {
    const nth = (perDay.get(entry.date) ?? 0) + 1;
    perDay.set(entry.date, nth);
    return { ...entry, id: firstId + index, index: nth, visibility: 'private' };
  });
  const [garden, , hard] = text.searches;
  const tag = (en: string, fr: string) => (language === 'fr' ? fr : en);
  return {
    entries,
    lifeEras: [
      era(1, text.eras[0], '2012-09-01', '2016-06-30', '🎓'),
      era(2, text.eras[1], '2016-09-01', '2023-08-31', '🏙️'),
      era(3, text.eras[2], '2023-09-01', null, '🌱', text.eraNote),
    ],
    savedSearches: [
      savedSearch(1, garden, null, { tags: [tag('walks', 'balades')], mood: '4,5' }),
      savedSearch(2, text.searches[1], 3, { favorites: false }),
      savedSearch(3, hard, null, { mood: '1,2' }),
    ],
    people: [{
      id: 1, name: 'Sam', handles: ['sam'], createdAt: '2026-01-10T09:00:00.000Z', updatedAt: '2026-01-10T09:00:00.000Z',
      dates: [{ kind: 'birthday', label: null, month: 5, day: 14, year: 1991 }],
    }],
  };
}
