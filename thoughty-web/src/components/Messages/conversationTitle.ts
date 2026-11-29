import type { Conversation } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';

/** How many writers a group holds at most, its creator included, as the API allows. */
export const GROUP_MEMBER_LIMIT = 20;
/** How long a group's name may be, as the API takes it. */
export const GROUP_NAME_MAX_LENGTH = 80;

/** The names of a group's other members, as a list in the reader's language ("lena, maya and noa"). */
export function memberNames(names: readonly string[], language: Language): string {
  return new Intl.ListFormat(language, { style: 'long', type: 'conjunction' }).format(names);
}

/**
 * What a conversation is called: the other writer's name one-to-one; a group's name, or else its members' names,
 * or "Only you" once no other member is left to show.
 */
export function conversationTitle(
  conversation: Pick<Conversation, 'writer' | 'group'>,
  language: Language,
  t: TranslationFunction,
): string {
  const { writer, group } = conversation;
  if (writer) return writer.username;
  if (group?.name) return group.name;
  const names = group?.members.map((member) => member.username) ?? [];
  return names.length > 0 ? memberNames(names, language) : t('groupJustYou');
}
