/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

export interface AiChatDownload {
  entryId: number;
  messages: { role: 'user' | 'assistant'; content: string }[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * The writer's chats with the AI about their entries (**Discuss this entry › With AI**), for their data download: one
 * per entry, the whole conversation as it is saved with the entry, recycle-bin entries included as their entries are.
 * A chat in a diary on the writer's own model is kept in their browser, never on the server, so it is not here; the
 * copies shared under an entry are in `sharedAiChats`.
 */
export async function collectAiChatsForDownload(runner: DownloadQueryRunner, userId: number): Promise<AiChatDownload[]> {
  return (await runner.query(
    `SELECT entry_id AS "entryId", messages, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM ai_chat_histories
      WHERE user_id = $1
      ORDER BY created_at, id`,
    [userId],
  )) as AiChatDownload[];
}
