import type { SharingQueryRunner } from '@/common/entry-audience';

/**
 * What sharing AI chats holds about the writer, for their data download: the chats they shared under their entries
 * (the copy readers see, when it was taken, and how many likes and comments it has), and the likes and comments
 * they left on other writers' shared chats. Never who liked or commented on theirs: that is the readers' data.
 */
export async function collectSharedAiChatsForDownload(runner: SharingQueryRunner, userId: number) {
  const [shared, likesGiven, commentsWritten] = (await Promise.all([
    runner.query(
      `SELECT sc.entry_id AS "entryId", sc.shared_at AS "sharedAt", sc.messages,
              (SELECT COUNT(*)::int FROM shared_ai_chat_likes l WHERE l.shared_chat_id = sc.id) AS "likeCount",
              (SELECT COUNT(*)::int FROM shared_ai_chat_comments c WHERE c.shared_chat_id = sc.id) AS "commentCount"
         FROM shared_ai_chats sc
        WHERE sc.user_id = $1
        ORDER BY sc.shared_at, sc.id`,
      [userId],
    ),
    runner.query(
      `SELECT sc.entry_id AS "entryId", l.created_at AS "likedAt"
         FROM shared_ai_chat_likes l JOIN shared_ai_chats sc ON sc.id = l.shared_chat_id
        WHERE l.user_id = $1
        ORDER BY l.created_at, sc.entry_id`,
      [userId],
    ),
    runner.query(
      `SELECT c.id, sc.entry_id AS "entryId", c.content, c.created_at AS "createdAt"
         FROM shared_ai_chat_comments c JOIN shared_ai_chats sc ON sc.id = c.shared_chat_id
        WHERE c.user_id = $1
        ORDER BY c.created_at, c.id`,
      [userId],
    ),
  ])) as [unknown[], unknown[], unknown[]];
  return { shared, likesGiven, commentsWritten };
}
