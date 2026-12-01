import './SharedDiaries.css';
import type { Entry, TranslationFunction } from '../../types';
import { FeedAvatar } from '../FeedPage/FeedAuthor';

/** Who wrote an entry of a shared diary, or a co-writer who has left it: their picture and name. */
export default function EntryAuthorChip({ entry, t }: { readonly entry: Pick<Entry, 'author'>; readonly t: TranslationFunction }) {
  const { author } = entry;
  if (!author) return null;
  const username = author.username ?? t('sharedDiaryFormerMember');
  let label = t('sharedDiaryWrittenBy', { username });
  if (author.you) label = t('sharedDiaryWrittenByYou');
  else if (author.formerMember) label = t('sharedDiaryWrittenByFormer', { username });
  return (
    <span className="entry-author-chip" title={label}>
      <FeedAvatar element="span" author={{ username: author.username ?? '?', avatarUrl: author.avatarUrl }} />
      <span className="entry-author-name">{label}</span>
    </span>
  );
}
