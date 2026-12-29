import type { ReactNode } from 'react';
import type { FeedService, PublicFeedEntry } from '../../services/api';
import type { Language } from '../../utils/translations';
import EntryContentRenderer from '../EntryContentRenderer/EntryContentRenderer';
import ListenButton from '../ListenButton/ListenButton';
import { formatCardDate } from '../ShareImageCard/shareCardLayout';
import SharedAiChatButton from '../SharedAiChat/SharedAiChatButton';
import EntryComments from './EntryComments';
import FeedAuthor, { type FollowControl } from './FeedAuthor';
import FeedTeaser from './FeedTeaser';
import LikeButton from './LikeButton';
import SaveButton from './SaveButton';

interface FeedSpeechControls {
  readonly supported: boolean;
  readonly speaking: boolean;
  readonly activeEntryId: number | null;
  readonly readEntry: (entry: PublicFeedEntry) => void;
  readonly readFromEntry: (entry: PublicFeedEntry) => void;
  readonly stop: () => void;
}

interface FeedEntryCardProps {
  readonly entry: PublicFeedEntry;
  readonly isOwn: boolean;
  readonly follow: FollowControl;
  readonly writerMenu?: ReactNode;
  readonly speech: FeedSpeechControls;
  readonly theme: 'light' | 'dark';
  readonly uiLanguage: Language;
  readonly currentUserId?: number;
  readonly feedService: FeedService;
  readonly hiddenAuthorIds: ReadonlySet<number>;
  readonly entryId?: number;
  readonly openAiChat?: boolean;
  readonly onOpenTopic?: (topic: string) => void;
  readonly onRefreshLikes: (id: number) => void;
  readonly onWriteAbout?: (entry: PublicFeedEntry) => void;
  readonly onShareImage: (entry: PublicFeedEntry) => void;
  readonly t: (key: string, params?: Record<string, string | number>) => string;
}

function FeedEntryCard({
  entry,
  isOwn,
  follow,
  writerMenu,
  speech,
  theme,
  uiLanguage,
  currentUserId,
  feedService,
  hiddenAuthorIds,
  entryId,
  openAiChat = false,
  onOpenTopic,
  onRefreshLikes,
  onWriteAbout,
  onShareImage,
  t,
}: FeedEntryCardProps) {
  if (entry.locked) {
    return <FeedTeaser entry={entry} follow={follow} menu={writerMenu} t={t} />;
  }

  return (
    <article className={`feed-entry${speech.activeEntryId === entry.id ? ' reading' : ''}`}>
      <FeedAuthor
        author={entry.author}
        date={entry.date}
        time={entry.timeOfDay}
        t={t}
        follow={isOwn ? undefined : follow}
        menu={writerMenu}
        audience={entry.visibility === 'selected' ? (isOwn ? 'selectedPeople' : 'sharedWithYou') : undefined}
      />
      {entry.title && <h2 className="feed-entry-title">{entry.title}</h2>}
      <div className="feed-content privacy-text">
        <EntryContentRenderer content={entry.content} format={entry.format} />
      </div>
      {entry.tags.length > 0 && (
        <ul className="feed-tags" aria-label={t('tags')}>
          {entry.tags.map((entryTag) => (
            <li key={entryTag}>
              {onOpenTopic ? (
                <button
                  type="button"
                  className="feed-tag"
                  title={t('feedOpenTopic', { tag: entryTag })}
                  onClick={() => onOpenTopic(entryTag)}
                >
                  #{entryTag}
                </button>
              ) : `#${entryTag}`}
            </li>
          ))}
        </ul>
      )}
      <EntryComments
        entryId={entry.id}
        authorName={entry.author.username}
        commentCount={entry.commentCount}
        currentUserId={currentUserId}
        feedService={feedService}
        theme={theme}
        hiddenAuthorIds={hiddenAuthorIds}
        initiallyOpen={entryId !== undefined}
        onRemoteChange={() => onRefreshLikes(entry.id)}
        t={t}
        actions={(
          <>
            <LikeButton
              liked={entry.liked}
              likeCount={entry.likeCount}
              canLike={!isOwn}
              label={t('likeEntryBy', { username: entry.author.username })}
              onChange={(like) => feedService.setEntryLike(entry.id, like)}
              t={t}
            />
            {entry.aiChatShared && (
              <SharedAiChatButton
                entryId={entry.id}
                username={entry.author.username}
                currentUserId={currentUserId}
                theme={theme}
                initiallyOpen={entryId !== undefined && openAiChat}
                t={t}
              />
            )}
            {speech.supported && (
              <ListenButton
                entryId={entry.id}
                speaking={speech.speaking}
                activeEntryId={speech.activeEntryId}
                onListenOne={() => speech.readEntry(entry)}
                onListenFrom={() => speech.readFromEntry(entry)}
                onStop={speech.stop}
                theme={theme}
                menuAlign="start"
                label={t('listenEntryBy', { username: entry.author.username })}
                t={t}
              />
            )}
            {!isOwn && (
              <>
                <SaveButton
                  saved={entry.saved}
                  label={t('saveEntryBy', { username: entry.author.username })}
                  onChange={(save) => feedService.setEntrySaved(entry.id, save)}
                  t={t}
                />
                {onWriteAbout && (
                  <button
                    type="button"
                    className="feed-entry-action"
                    aria-label={t('writeAboutEntryBy', { username: entry.author.username })}
                    onClick={() => onWriteAbout(entry)}
                  >
                    <span className="codicon codicon-edit" aria-hidden="true" />
                    {t('writeAboutThis')}
                  </button>
                )}
              </>
            )}
            {isOwn && (
              <button
                type="button"
                className="feed-share-image"
                title={t('shareAsImage')}
                aria-label={t('shareAsImageBy', { date: formatCardDate(entry.date, uiLanguage) })}
                onClick={() => onShareImage(entry)}
              >
                <span className="codicon codicon-file-media" aria-hidden="true" />
                {t('shareAsImage')}
              </button>
            )}
          </>
        )}
      />
    </article>
  );
}

export default FeedEntryCard;
