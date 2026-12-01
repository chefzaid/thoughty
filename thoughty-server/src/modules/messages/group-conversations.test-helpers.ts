import { appSettingsWith, type AppSettingsFixture } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import { NotificationRead } from '@/database/entities';
import { NotificationsService } from '../social/notifications.service';
import { ConversationsService } from './conversations.service';
import { GroupConversationsService } from './group-conversations.service';

/** The services and shortcuts the group conversation specs share, on a PostgreSQL test database. */
export function groupTestKit(dataSource: DataSource, limits: AppSettingsFixture['limits'] = {}) {
  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const settings = appSettingsWith({ limits });
  const conversations = new ConversationsService(dataSource, settings);
  const groups = new GroupConversationsService(dataSource, conversations, settings);
  const notifications = new NotificationsService(dataSource.getRepository(NotificationRead));
  return {
    query,
    conversations,
    groups,
    notifications,
    async writer(name: string): Promise<number> {
      const [row] = (await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      )) as { id: number }[];
      return row.id;
    },
    followEachOther: (left: number, right: number) =>
      query(
        `INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`,
        [left, right],
      ),
    block: (blocker: number, blocked: number) =>
      query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [blocker, blocked]),
    /** The bodies of the group's messages the reader is shown, oldest first. */
    bodies: async (userId: number, conversationId: number) =>
      (await conversations.thread(userId, conversationId)).messages.map((message) => message.body),
    /** The names of the group's other members the reader is shown. */
    members: async (userId: number, conversationId: number) =>
      (await conversations.thread(userId, conversationId)).conversation.group?.members.map(
        (member) => member.username,
      ),
    messageNotifications: async (userId: number) =>
      (await notifications.list(userId)).notifications.filter(
        (notification) => notification.type === 'message',
      ),
  };
}
