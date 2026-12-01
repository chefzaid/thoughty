/**
 * What the API tells the browsers of signed-in writers, through PostgreSQL `NOTIFY` on one channel: every API
 * replica listens to it (`modules/realtime`) and pushes each event to its own sockets. An event only says that
 * something changed; the browser reads it again through the REST routes, so every visibility rule stays there.
 *
 * Sent from a transaction, a notification is delivered when it commits and never when it rolls back.
 */
export const REALTIME_CHANNEL = 'thoughty_realtime';

/** Something changed in a conversation for these writers: a new message, its members or its name. */
export interface ConversationChangedEvent {
  type: 'conversation';
  conversationId: number;
  userIds: number[];
}

/** The writer's sessions were revoked (or their password changed, or the account deleted) at `at`, in seconds. */
export interface SessionsEndedEvent {
  type: 'sessions';
  userId: number;
  at: number;
}

/**
 * Something changed in the writer's notifications: someone liked or commented on their entry, liked their
 * comment, followed them or asked to (or took it back). The browser reads the bell's count again.
 */
export interface ActivityEvent {
  type: 'activity';
  userId: number;
}

/**
 * The comments or likes of an entry in the feed changed. Each replica tells those of its writers the entry concerns
 * (its writer and the writers who commented on it and may still read it), found with one query when the event
 * arrives, so the payload stays one id however many commented.
 */
export interface EntryChangedEvent {
  type: 'entry';
  entryId: number;
}

/**
 * A writer published entries: made public, or shared with selected people (`entryIds`, at most
 * {@link PUBLISHED_ENTRY_IDS_LIMIT}). Each replica tells those of its writers who follow them (an approved follow,
 * neither muted nor blocked either way) and whom the feed shows one of them, found with one query, so the payload
 * stays a few ids however many follow.
 */
export interface EntryPublishedEvent {
  type: 'published';
  authorId: number;
  entryIds: number[];
}

/**
 * How many entry ids one `published` event carries, so it stays well within PostgreSQL's 8000-byte `NOTIFY`
 * payload; a bulk publish of more announces its first ones, and the feed's polling finds the rest.
 */
export const PUBLISHED_ENTRY_IDS_LIMIT = 200;

/**
 * An entry of the shared diary `diaryId` that `authorId` wrote was written, changed, moved, deleted or restored, or
 * its files changed (ADR 0026). Sent by the database itself (migration `1791936000000-shared-diary-realtime`), never
 * for a sealed or locked entry. Each replica tells those of its writers who are active members of the diary and have
 * no block with the author.
 */
export interface DiaryEntriesEvent {
  type: 'diaryEntries';
  diaryId: number;
  authorId: number;
}

/**
 * The active membership of `userId` in the diary `diaryId` started, ended or changed: they joined, left, were
 * removed or blocked, or the diary was deleted. Sent by the database; each replica tells that writer and the
 * diary's active members.
 */
export interface DiaryMembersEvent {
  type: 'diaryMembers';
  diaryId: number;
  userId: number;
}

export type RealtimeEvent =
  | ConversationChangedEvent
  | SessionsEndedEvent
  | ActivityEvent
  | EntryChangedEvent
  | EntryPublishedEvent
  | DiaryEntriesEvent
  | DiaryMembersEvent;


/** A `DataSource`, an `EntityManager` (inside a transaction) or a repository: anything that runs a query. */
export interface RealtimeQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * Tells every member of the conversation, and `alsoUserIds` (a member who just left), that it changed. The
 * members are read in the same statement, so a member added or removed in the same transaction counts.
 */
export async function notifyConversationMembers(
  runner: RealtimeQueryRunner,
  conversationId: number,
  alsoUserIds: number[] = [],
): Promise<void> {
  await runner.query(
    `SELECT pg_notify($1, json_build_object(
       'type', 'conversation',
       'conversationId', $2::int,
       'userIds', (SELECT COALESCE(json_agg(id ORDER BY id), '[]'::json) FROM (
         SELECT user_id AS id FROM conversation_members WHERE conversation_id = $2
         UNION SELECT unnest($3::int[])
       ) ids)
     )::text)`,
    [REALTIME_CHANNEL, conversationId, alsoUserIds],
  );
}

/** Closes the writer's sockets on every replica, and refuses the access tokens issued before now for new ones. */
export async function notifySessionsEnded(
  runner: RealtimeQueryRunner,
  userId: number,
): Promise<void> {
  const event: SessionsEndedEvent = { type: 'sessions', userId, at: Math.floor(Date.now() / 1000) };
  await runner.query('SELECT pg_notify($1, $2)', [REALTIME_CHANNEL, JSON.stringify(event)]);
}

/** Sends the events in one statement: from a transaction, all of them when it commits and none when it rolls back. */
export async function notifyRealtime(
  runner: RealtimeQueryRunner,
  events: readonly (ActivityEvent | EntryChangedEvent | EntryPublishedEvent)[],
): Promise<void> {
  if (events.length === 0) return;
  await runner.query('SELECT pg_notify($1, payload) FROM unnest($2::text[]) AS payload', [
    REALTIME_CHANNEL,
    events.map((event) => JSON.stringify(event)),
  ]);
}

/** The bell of `recipientId` changed because of `actorId`; nothing when they are the same writer. */
export function activityFor(recipientId: number, actorId: number): ActivityEvent[] {
  return recipientId === actorId ? [] : [{ type: 'activity', userId: recipientId }];
}

export const entryChanged = (entryId: number): EntryChangedEvent => ({ type: 'entry', entryId });

export const entryPublished = (authorId: number, entryIds: readonly number[]): EntryPublishedEvent => ({
  type: 'published',
  authorId,
  entryIds: entryIds.slice(0, PUBLISHED_ENTRY_IDS_LIMIT),
});

const isId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

/** A notification's payload as an event, or null when it is not one (it is never trusted further). */
export function parseRealtimeEvent(payload: string | undefined): RealtimeEvent | null {
  let value: unknown;
  try {
    value = JSON.parse(payload ?? '');
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const event = value as Record<string, unknown>;
  if (event.type === 'conversation' && isId(event.conversationId) && Array.isArray(event.userIds)) {
    return {
      type: 'conversation',
      conversationId: event.conversationId,
      userIds: event.userIds.filter(isId),
    };
  }
  if (event.type === 'sessions' && isId(event.userId) && Number.isInteger(event.at)) {
    return { type: 'sessions', userId: event.userId, at: event.at as number };
  }
  if (event.type === 'activity' && isId(event.userId)) {
    return { type: 'activity', userId: event.userId };
  }
  if (event.type === 'entry' && isId(event.entryId)) return entryChanged(event.entryId);
  if (event.type === 'published' && isId(event.authorId) && Array.isArray(event.entryIds)) {
    return entryPublished(event.authorId, event.entryIds.filter(isId));
  }
  if (event.type === 'diaryEntries' && isId(event.diaryId) && isId(event.authorId)) {
    return { type: 'diaryEntries', diaryId: event.diaryId, authorId: event.authorId };
  }
  if (event.type === 'diaryMembers' && isId(event.diaryId) && isId(event.userId)) {
    return { type: 'diaryMembers', diaryId: event.diaryId, userId: event.userId };
  }
  return null;
}
