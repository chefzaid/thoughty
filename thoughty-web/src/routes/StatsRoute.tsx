import { useNavigate } from 'react-router-dom';

import DiaryTabs from '../components/DiaryTabs/DiaryTabs';
import Stats from '../components/Stats/Stats';
import { getPathForView } from '../types';
import { ENTRY_PERMALINK_PARAM } from '../utils/appRouting';
import type { Diary } from '../types';
import type { TagMetadataMap } from '../utils/tagMetadata';

interface StatsRouteProps {
  readonly diaries: Diary[];
  readonly currentDiaryId: number | null;
  readonly onDiaryChange: (diaryId: number | null) => void;
  readonly onManageDiaries: () => void;
  /** The writer turned Life tracking on in Profile: its goals show beside the writing goal. */
  readonly lifeTracking?: boolean;
  readonly onOpenJournalDay?: (date: string) => void | Promise<void>;
  readonly onOpenJournalTag?: (tag: string) => void;
  readonly onSearchJournal?: (word: string) => void;
  readonly theme?: 'light' | 'dark';
  readonly t: (key: string, params?: Record<string, string | number>) => string;
  readonly tagMetadata?: TagMetadataMap;
  readonly language?: string;
}

function StatsRoute({
  diaries,
  currentDiaryId,
  onDiaryChange,
  onManageDiaries,
  lifeTracking,
  onOpenJournalDay,
  onOpenJournalTag,
  onSearchJournal,
  theme,
  t,
  tagMetadata,
  language,
}: Readonly<StatsRouteProps>) {
  const navigate = useNavigate();

  return (
    <>
      <DiaryTabs
        diaries={diaries}
        currentDiaryId={currentDiaryId}
        onDiaryChange={onDiaryChange}
        onManageDiaries={onManageDiaries}
        theme={theme}
        t={t}
      />
      <Stats
        theme={theme}
        t={t}
        diaryId={currentDiaryId}
        diaryName={diaries.find((diary) => diary.id === currentDiaryId)?.name}
        onOpenJournalDay={onOpenJournalDay}
        onOpenJournalTag={onOpenJournalTag}
        onSearchJournal={onSearchJournal}
        onOpenEntry={(entryId) => navigate(`${getPathForView('journal')}?${ENTRY_PERMALINK_PARAM}=${entryId}`)}
        onManageDiaries={onManageDiaries}
        lifeTracking={lifeTracking}
        tagMetadata={tagMetadata}
        language={language}
      />
    </>
  );
}

export default StatsRoute;