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

export type RealtimeEvent = ConversationChangedEvent | SessionsEndedEvent;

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
  return null;
}
