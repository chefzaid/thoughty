import type { Page } from '@playwright/test';

import type { components } from '../../src/generated/openapi';
import { setupMockApp } from '../support/mockApp';
import type { MockConversation } from '../support/mockApp.routes.messages';
import type { MockComment, MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';
import { DEMO_NOW, demoOptions, type DemoLanguage } from './demoJournal';

/**
 * The demo writer's social life, for the sharing, messages and moderation screenshots: four made-up writers
 * besides Robin (no real person is named). Maya and Sam follow Robin back; Lena approves her followers, so Robin
 * reads only a teaser of hers; Ines does not follow Robin back and sent a message request. Robin's walk by the
 * river is public, with comments (one pinned, one hidden), and is shared in a message to Maya; Robin made a group
 * with Maya and Sam. Every date is on or before the demo's fixed day.
 */

type Writer = components['schemas']['FollowedUserDto'];

export const WRITERS = {
  maya: { id: 2, username: 'maya' },
  sam: { id: 3, username: 'sam' },
  lena: { id: 4, username: 'lena' },
  ines: { id: 5, username: 'ines' },
} as const;

/** Robin's entry made public for these shots: the walk by the river (`demoJournal.ts`). */
export const ROBINS_PUBLIC_ENTRY = 2;
export const MAYA_MARKET = 201;
export const MAYA_SHARED = 204;
export const CONVERSATION_WITH_MAYA = 31;
export const GROUP = 32;
export const REQUEST_FROM_INES = 33;

const writer = (name: keyof typeof WRITERS, followedAt = '2026-02-03T09:00:00.000Z'): Writer => ({ ...WRITERS[name], avatarUrl: null, followedAt });
const person = (name: keyof typeof WRITERS) => ({ ...WRITERS[name], avatarUrl: null });

interface SocialText {
  readonly entries: {
    readonly market: Pick<MockEntry, 'title' | 'content' | 'tags'>;
    readonly bike: Pick<MockEntry, 'title' | 'content' | 'tags'>;
    readonly letters: Pick<MockEntry, 'title' | 'content' | 'tags'>;
    readonly lake: Pick<MockEntry, 'title' | 'content' | 'tags'>;
    readonly fresh: Pick<MockEntry, 'title' | 'content' | 'tags'>;
  };
  readonly comments: { readonly pinned: string; readonly question: string; readonly hidden: string; readonly market: string };
  readonly chat: readonly [string, string, string, string];
  readonly group: { readonly name: string; readonly messages: readonly [string, string, string] };
  readonly request: string;
  readonly list: string;
}

const TEXT: Record<DemoLanguage, SocialText> = {
  en: {
    entries: {
      market: {
        title: 'Market morning',
        content: 'The cherry seller was back at the corner. I bought far too many and ate half of them on the way home.',
        tags: ['market', 'gratitude'],
      },
      bike: {
        title: 'Fixing the old bike',
        content: 'Two hours, one new chain and a lot of grease. It rides again, and it squeaks a little less than I do.',
        tags: ['bikes', 'weekend'],
      },
      letters: { title: 'Letters from my grandmother', content: 'A box of her letters turned up in the attic.', tags: ['family'] },
      lake: {
        title: 'Rain on the lake',
        content: 'We sat under the boathouse roof and watched the rain cross the lake in long grey lines. Nobody said much. It was perfect.',
        tags: ['walks'],
      },
      fresh: { title: 'First swim of the year', content: 'The lake was freezing and I stayed in for one whole minute.', tags: ['walks'] },
    },
    comments: {
      pinned: 'The light on the river in May is the best thing about this town.',
      question: 'Which way did you take? I want to try it on Sunday.',
      hidden: 'Find more walks like this on my channel, link in my name!',
      market: 'Save me some next time!',
    },
    chat: [
      'I walked the river path you told me about. You were right about the light.',
      'So glad! Did you see the herons by the old mill?',
      'Two of them. They did not care about me at all.',
      'Cherries at the market this morning, if you want some.',
    ],
    group: {
      name: 'Sunday walkers',
      messages: ['Shall we try the forest loop on Sunday?', 'Yes! 10 at the station?', 'I will bring coffee.'],
    },
    request: 'Your garden entries are lovely. May I ask how you grow your radishes?',
    list: 'Walking friends',
  },
  fr: {
    entries: {
      market: {
        title: 'Matin de marché',
        content: 'Le marchand de cerises était revenu au coin de la rue. J’en ai acheté beaucoup trop et j’en ai mangé la moitié sur le chemin.',
        tags: ['marché', 'gratitude'],
      },
      bike: {
        title: 'Réparer le vieux vélo',
        content: 'Deux heures, une chaîne neuve et beaucoup de graisse. Il roule de nouveau, et il grince un peu moins que moi.',
        tags: ['vélo', 'week-end'],
      },
      letters: { title: 'Les lettres de ma grand-mère', content: 'Une boîte de ses lettres est réapparue au grenier.', tags: ['famille'] },
      lake: {
        title: 'Pluie sur le lac',
        content: 'Nous étions sous le toit du hangar à bateaux à regarder la pluie traverser le lac en longues lignes grises. Personne ne parlait beaucoup. C’était parfait.',
        tags: ['balades'],
      },
      fresh: { title: 'Première baignade de l’année', content: 'Le lac était glacé et je suis resté dedans une minute entière.', tags: ['balades'] },
    },
    comments: {
      pinned: 'La lumière sur la rivière en mai, c’est ce que cette ville a de plus beau.',
      question: 'Tu es passé par où ? Je veux essayer dimanche.',
      hidden: 'Retrouvez d’autres balades sur ma chaîne, lien dans mon nom !',
      market: 'Garde-m’en quelques-unes la prochaine fois !',
    },
    chat: [
      'J’ai pris le chemin de la rivière dont tu m’avais parlé. Tu avais raison pour la lumière.',
      'Trop bien ! Tu as vu les hérons près du vieux moulin ?',
      'Deux. Ils se fichaient complètement de moi.',
      'Des cerises au marché ce matin, si tu en veux.',
    ],
    group: {
      name: 'Marcheurs du dimanche',
      messages: ['On tente la boucle de la forêt dimanche ?', 'Oui ! 10 h à la gare ?', 'J’apporte le café.'],
    },
    request: 'Vos entrées sur le jardin sont superbes. Puis-je vous demander comment vous faites pousser vos radis ?',
    list: 'Amis de balade',
  },
  es: {
    entries: {
      market: {
        title: 'Mañana de mercado',
        content: 'El vendedor de cerezas había vuelto a la esquina. Compré demasiadas y me comí la mitad de camino a casa.',
        tags: ['mercado', 'gratitud'],
      },
      bike: {
        title: 'Arreglar la bici vieja',
        content: 'Dos horas, una cadena nueva y mucha grasa. Vuelve a rodar, y chirría un poco menos que yo.',
        tags: ['bicis', 'fin de semana'],
      },
      letters: { title: 'Las cartas de mi abuela', content: 'Apareció en el desván una caja con sus cartas.', tags: ['familia'] },
      lake: {
        title: 'Lluvia sobre el lago',
        content: 'Nos sentamos bajo el tejado del cobertizo de las barcas a ver cómo la lluvia cruzaba el lago en largas líneas grises. Nadie habló mucho. Fue perfecto.',
        tags: ['paseos'],
      },
      fresh: { title: 'El primer baño del año', content: 'El lago estaba helado y aguanté dentro un minuto entero.', tags: ['paseos'] },
    },
    comments: {
      pinned: 'La luz sobre el río en mayo es lo mejor de esta ciudad.',
      question: '¿Por dónde fuiste? Quiero probarlo el domingo.',
      hidden: '¡Más paseos como este en mi canal, enlace en mi nombre!',
      market: '¡Guárdame algunas la próxima vez!',
    },
    chat: [
      'Hice el camino del río que me contaste. Tenías razón con la luz.',
      '¡Qué bien! ¿Viste las garzas junto al molino viejo?',
      'Dos. No les importé lo más mínimo.',
      'Hay cerezas en el mercado esta mañana, si quieres.',
    ],
    group: {
      name: 'Caminantes del domingo',
      messages: ['¿Probamos la ruta del bosque el domingo?', '¡Sí! ¿A las 10 en la estación?', 'Yo llevo el café.'],
    },
    request: 'Tus entradas sobre el huerto son preciosas. ¿Puedo preguntarte cómo cultivas los rábanos?',
    list: 'Amigos de paseo',
  },
};

const othersEntry = (id: number, author: keyof typeof WRITERS, date: string, createdAt: string, text: Pick<MockEntry, 'title' | 'content' | 'tags'>, extra: Partial<MockEntry> = {}): MockEntry => ({
  id, userId: WRITERS[author].id, authorUsername: WRITERS[author].username, date, index: 1, createdAt,
  format: 'plain', visibility: 'public', ...text, ...extra,
});

/** An entry Maya publishes while the feed is open, for the banner that offers it. */
export function freshEntry(language: DemoLanguage): MockEntry {
  return othersEntry(205, 'maya', '2026-05-14', '2026-05-14T08:25:00.000Z', TEXT[language].entries.fresh);
}

/** The other writers' entries in the feed, newest first. */
function feedEntries(language: DemoLanguage): MockEntry[] {
  const { entries } = TEXT[language];
  return [
    othersEntry(MAYA_MARKET, 'maya', '2026-05-14', '2026-05-14T07:10:00.000Z', entries.market, { time_of_day: '09:05', likeCount: 4 }),
    othersEntry(MAYA_SHARED, 'maya', '2026-05-13', '2026-05-13T17:30:00.000Z', entries.lake, {
      visibility: 'selected', audience: { readerIds: [1], listIds: [] }, likeCount: 1,
    }),
    othersEntry(202, 'sam', '2026-05-13', '2026-05-13T10:00:00.000Z', entries.bike, { likeCount: 2 }),
    othersEntry(203, 'lena', '2026-05-12', '2026-05-12T19:00:00.000Z', entries.letters),
  ];
}

function comments(language: DemoLanguage): MockComment[] {
  const text = TEXT[language].comments;
  const by = (name: keyof typeof WRITERS) => ({ userId: WRITERS[name].id, username: WRITERS[name].username });
  return [
    { id: 1, entryId: ROBINS_PUBLIC_ENTRY, ...by('maya'), content: text.pinned, createdAt: '2026-05-13T18:40:00.000Z', likeCount: 2, pinned: true },
    { id: 2, entryId: ROBINS_PUBLIC_ENTRY, ...by('sam'), content: text.question, createdAt: '2026-05-13T19:05:00.000Z', likeCount: 1 },
    { id: 3, entryId: ROBINS_PUBLIC_ENTRY, ...by('ines'), content: text.hidden, createdAt: '2026-05-13T21:12:00.000Z', hidden: true },
    { id: 4, entryId: MAYA_MARKET, ...by('sam'), content: text.market, createdAt: '2026-05-14T07:40:00.000Z', likeCount: 1 },
  ];
}

function conversations(language: DemoLanguage): MockConversation[] {
  const { chat, group, request } = TEXT[language];
  return [
    {
      id: CONVERSATION_WITH_MAYA,
      writer: person('maya'),
      lastReadMessageId: 3,
      messages: [
        { id: 1, senderId: 1, body: chat[0], createdAt: '2026-05-13T17:02:00.000Z', entryId: ROBINS_PUBLIC_ENTRY },
        { id: 2, senderId: 2, body: chat[1], createdAt: '2026-05-13T17:20:00.000Z' },
        { id: 3, senderId: 1, body: chat[2], createdAt: '2026-05-13T17:24:00.000Z' },
        { id: 4, senderId: 2, body: chat[3], createdAt: '2026-05-14T07:15:00.000Z' },
      ],
    },
    {
      id: GROUP,
      writer: null,
      group: { name: group.name, creatorId: 1, members: [person('maya'), person('sam')] },
      lastReadMessageId: 7,
      messages: [
        { id: 5, senderId: 1, body: group.messages[0], createdAt: '2026-05-12T16:00:00.000Z' },
        { id: 6, senderId: 3, body: group.messages[1], createdAt: '2026-05-12T16:12:00.000Z' },
        { id: 7, senderId: 2, body: group.messages[2], createdAt: '2026-05-12T16:30:00.000Z' },
      ],
    },
    {
      id: REQUEST_FROM_INES,
      writer: person('ines'),
      request: { sentByMe: false, status: 'pending' },
      lastReadMessageId: 0,
      messages: [{ id: 8, senderId: 5, body: request, createdAt: '2026-05-14T05:50:00.000Z' }],
    },
  ];
}

/** The bell's notices about Robin's public entry; the unread messages add their own. */
const NOTIFICATIONS: NonNullable<SetupMockAppOptions['notifications']> = [
  {
    id: 'entryLike:12', type: 'entryLike', createdAt: '2026-05-14T06:30:00.000Z', unread: true,
    actor: { id: 3, username: 'sam', avatarUrl: null },
    entry: { id: ROBINS_PUBLIC_ENTRY, date: '2026-05-13', index: 1, title: null },
    comment: null, conversation: null, moderation: null, aiAccess: null, diary: null,
  },
  {
    id: 'comment:2', type: 'comment', createdAt: '2026-05-13T19:05:00.000Z', unread: false,
    actor: { id: 3, username: 'sam', avatarUrl: null },
    entry: { id: ROBINS_PUBLIC_ENTRY, date: '2026-05-13', index: 1, title: null },
    comment: { id: 2, excerpt: '' }, conversation: null, moderation: null, aiAccess: null, diary: null,
  },
];

/** The social demo's mock app options in a language: the demo journal, its walk made public, and the writers around it. */
export function socialOptions(language: DemoLanguage, extra: SetupMockAppOptions = {}): SetupMockAppOptions {
  const base = demoOptions(language);
  const own = (base.initialEntries ?? []).map((entry) => (entry.id === ROBINS_PUBLIC_ENTRY
    ? { ...entry, visibility: 'public' as const, likeCount: 3, createdAt: '2026-05-13T16:15:00.000Z' }
    : entry));
  const entryTitle = own.find((entry) => entry.id === ROBINS_PUBLIC_ENTRY)?.title ?? null;
  const commentText = comments(language).find((comment) => comment.id === 2)!.content;
  return {
    ...base,
    initialEntries: [...own, ...feedEntries(language)],
    followedUserIds: [WRITERS.maya.id, WRITERS.sam.id],
    followedTopics: [TEXT[language].entries.lake.tags[0]!],
    writers: { followers: [writer('maya', '2026-01-20T10:00:00.000Z'), writer('sam')] },
    followApproval: { approvingAuthorIds: [WRITERS.lena.id] },
    comments: comments(language),
    likedEntryIds: [MAYA_MARKET],
    conversations: conversations(language),
    messageRequests: { enabled: true },
    notifications: NOTIFICATIONS.map((notification) => ({
      ...notification,
      entry: notification.entry ? { ...notification.entry, title: entryTitle } : null,
      comment: notification.comment ? { ...notification.comment, excerpt: commentText } : null,
    })),
    ...extra,
  };
}

/** The name of Robin's list of followers, in a language. */
export const listName = (language: DemoLanguage) => TEXT[language].list;
export const groupName = (language: DemoLanguage) => TEXT[language].group.name;

/** Opens `path` as the demo writer with the social demo, on the fixed day. */
export async function openSocial(page: Page, language: DemoLanguage, path: string, extra: SetupMockAppOptions = {}) {
  await page.clock.setFixedTime(DEMO_NOW);
  const mock = await setupMockApp(page, socialOptions(language, extra));
  await page.goto(path);
  return mock;
}
