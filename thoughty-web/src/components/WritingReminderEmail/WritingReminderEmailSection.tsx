import type { Diary, TranslationFunction } from '../../types';
import { createWritingReminderEmailService } from '../../services/api';
import type { Language } from '../../utils/translations';
import OptInEmailSection, { type OptInEmailCopyKeys } from '../OptInEmail/OptInEmailSection';
import { usePushDeviceList } from './usePushDevices';
import { WRITING_REMINDER_EMAIL_QUERY_KEY } from './writingReminderQuery';

const COPY: OptInEmailCopyKeys = {
  title: 'writingReminderEmailTitle',
  intro: 'writingReminderEmailIntro',
  enable: 'writingReminderEmailEnable',
  enableDescription: 'writingReminderEmailEnableDescription',
  next: 'writingReminderEmailNext',
  privacy: 'writingReminderEmailPrivacy',
  turnedOn: 'writingReminderEmailTurnedOn',
  turnedOff: 'writingReminderEmailTurnedOff',
  saved: 'writingReminderEmailSaved',
  loadFailed: 'writingReminderEmailLoadFailed',
  saveFailed: 'writingReminderEmailSaveFailed',
};

interface WritingReminderEmailSectionProps {
  readonly diaries: readonly Diary[];
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * The profile's opt-in writing reminder: each day not yet written, at the chosen local hour, opening the composer on
 * the chosen diary. The writer's devices (`WritingReminderDeviceSection`) follow the same hour, zone and diary, which
 * stay on screen while one has the reminder, even with the email off.
 */
function WritingReminderEmailSection(props: WritingReminderEmailSectionProps) {
  const devices = usePushDeviceList();
  const sharedWithDevices = (devices.data?.devices.length ?? 0) > 0;
  return (
    <OptInEmailSection
      {...props}
      scheduleNote={sharedWithDevices ? props.t('writingReminderScheduleShared') : null}
      sectionId="writing-reminder-email"
      switchName="writingReminderEmail"
      queryKey={WRITING_REMINDER_EMAIL_QUERY_KEY}
      createService={createWritingReminderEmailService}
      copy={COPY}
    />
  );
}

export default WritingReminderEmailSection;
