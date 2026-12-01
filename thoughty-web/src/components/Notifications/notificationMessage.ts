import type { AppNotification } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { formatCardDate } from '../ShareImageCard/shareCardLayout';
import { memberNames } from '../Messages/conversationTitle';
import { REPORT_REASON_LABELS } from '../Moderation/reportReasons';

const MESSAGE_KEYS: Record<Exclude<AppNotification['type'], 'message' | 'moderation' | 'aiAccess'>, string> = {
    comment: 'notificationComment',
    entryLike: 'notificationEntryLike',
    commentLike: 'notificationCommentLike',
    follow: 'notificationFollow',
    followRequest: 'notificationFollowRequest',
    aiChatLike: 'notificationAiChatLike',
    aiChatComment: 'notificationAiChatComment',
    diaryInvite: 'notificationDiaryInvite',
};

const ICONS: Record<AppNotification['type'], string> = {
    comment: 'comment',
    entryLike: 'heart',
    commentLike: 'heart',
    follow: 'person-add',
    followRequest: 'person-add',
    message: 'mail',
    moderation: 'shield',
    aiAccess: 'sparkle',
    aiChatLike: 'heart',
    aiChatComment: 'comment',
    diaryInvite: 'book',
};

/**
 * What a moderation notice says: the decision about the writer's entry (its title, or else "your entry"), its
 * deadline or the end of a suspension, and the reason given, or that their sharing is restored; never who reported.
 */
function moderationMessage(notification: AppNotification, language: string, t: TranslationFunction): string {
    const moderation = notification.moderation;
    if (!moderation) return '';
    const dates = new Intl.DateTimeFormat(resolveLanguage(language), { dateStyle: 'long', timeStyle: 'short' });
    const decision = t(`notificationModeration_${moderation.action}`, {
        entry: notification.entry?.title
            ? t('notificationEntryTitle', { title: notification.entry.title })
            : t('notificationModerationEntry'),
        deadline: moderation.deadline ? dates.format(new Date(moderation.deadline)) : '',
        until: moderation.until ? dates.format(new Date(moderation.until)) : '',
    });
    return moderation.reason
        ? `${decision} ${t('notificationModerationReason', { reason: t(REPORT_REASON_LABELS[moderation.reason]) })}`
        : decision;
}

/**
 * What a notification says: who did what, on which entry (its title, or else its day); for messages, who wrote
 * and how many are unread, without the number in quiet mode, and in which group (its name, or else its members).
 */
export function notificationMessage(notification: AppNotification, language: string, t: TranslationFunction, quiet = false): string {
    const { entry, conversation } = notification;
    if (notification.type === 'moderation') return moderationMessage(notification, language, t);
    // An admin turned AI off for the writer or back on: never who, nor why
    if (notification.type === 'aiAccess') return t(notification.aiAccess?.enabled ? 'notificationAiAccessOn' : 'notificationAiAccessOff');
    const username = notification.actor?.username ?? '';
    if (notification.type === 'message') {
        const count = conversation?.messageCount ?? 1;
        const listLanguage = resolveLanguage(language);
        const group = conversation?.group;
        if (group) {
            const name = group.name ?? (group.memberNames.length > 0 ? memberNames(group.memberNames, listLanguage) : t('notificationGroupUnnamed'));
            return quiet
                ? t('notificationGroupMessageQuiet', { group: name })
                : pluralPhrase(t, 'notificationGroupMessage', count, listLanguage, { username, group: name });
        }
        return quiet
            ? t('notificationMessageQuiet', { username })
            : pluralPhrase(t, 'notificationMessage', count, listLanguage, { username });
    }
    // An invite to write in another writer's shared diary, named with its icon
    if (notification.type === 'diaryInvite') {
        const diary = notification.diary;
        return t('notificationDiaryInvite', { username, diary: diary ? `${diary.icon} ${diary.name}` : '' });
    }
    let entryLabel = '';
    if (entry?.title) {
        entryLabel = t('notificationEntryTitle', { title: entry.title });
    } else if (entry) {
        const date = formatCardDate(entry.date, language);
        entryLabel = t(notification.type === 'commentLike' ? 'notificationTheEntry' : 'notificationYourEntry', { date });
    }
    return t(MESSAGE_KEYS[notification.type], { username, entry: entryLabel });
}

/** The icon beside a notification: a comment, a heart for a like, a new follower or a request to follow, or a letter. */
export function notificationIcon(notification: AppNotification): string {
    return ICONS[notification.type];
}
