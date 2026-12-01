import type { ComponentProps } from 'react';
import DiaryManager from '../components/DiaryManager/DiaryManager';
import { useDiaryWritingReminders } from '../components/DiaryManager/useDiaryWritingReminders';
import { useFeatureFlag } from '../components/FeatureFlags/featureFlags';

type DiariesRouteProps = Omit<ComponentProps<typeof DiaryManager>, 'writingReminders' | 'onSaveWritingReminder' | 'sharing'>;

/** Manage Diaries, with each diary's own writing reminder hour, and sharing diaries while shared diaries are on. */
function DiariesRoute(props: Readonly<DiariesRouteProps>) {
  const { reminders, save } = useDiaryWritingReminders();
  const sharing = useFeatureFlag('sharedDiaries');
  return <DiaryManager {...props} writingReminders={reminders} onSaveWritingReminder={save} sharing={sharing} />;
}

export default DiariesRoute;
