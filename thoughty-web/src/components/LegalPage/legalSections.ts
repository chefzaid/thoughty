import type { PrivacySectionId } from '../../utils/privacySections';

export type LegalPageType = 'privacy' | 'terms';

/** A section of a legal page: its heading, its paragraphs and, for a list of facts, its items. */
export interface LegalSection {
  /** Its anchor (`/privacy#privacy-hosting`), which the help centre links to; the Terms have none. */
  readonly id?: PrivacySectionId;
  readonly title: string;
  readonly body: string;
  readonly items?: readonly string[];
}

export const LEGAL_SECTIONS: Record<LegalPageType, readonly LegalSection[]> = {
  privacy: [
    { id: 'privacy-intro', title: 'privacyIntroTitle', body: 'privacyIntroBody' },
    { id: 'privacy-data', title: 'privacyDataTitle', body: 'privacyDataBody' },
    { id: 'privacy-device', title: 'privacyDeviceTitle', body: 'privacyDeviceBody' },
    { id: 'privacy-hosting', title: 'privacyHostingTitle', body: 'privacyHostingBody' },
    {
      id: 'privacy-processors',
      title: 'privacyProcessorsTitle',
      body: 'privacyProcessorsBody',
      items: [
        'privacyProcessorNetwork',
        'privacyProcessorAi',
        'privacyProcessorEmail',
        'privacyProcessorFiles',
        'privacyProcessorGoogle',
        'privacyProcessorCloud',
        'privacyProcessorPush',
        'privacyProcessorsNone',
      ],
    },
    {
      id: 'privacy-retention',
      title: 'privacyRetentionTitle',
      body: 'privacyRetentionBody',
      items: [
        'privacyRetentionJournal',
        'privacyRetentionBin',
        'privacyRetentionAccount',
        'privacyRetentionActivity',
        'privacyRetentionSessions',
        'privacyRetentionSignUp',
        'privacyRetentionLinks',
        'privacyRetentionLogs',
        'privacyRetentionBackups',
      ],
    },
    { id: 'privacy-control', title: 'privacyControlTitle', body: 'privacyControlBody' },
    { id: 'privacy-security', title: 'privacySecurityTitle', body: 'privacySecurityBody' },
    { id: 'privacy-moderation', title: 'privacyModerationTitle', body: 'privacyModerationBody' },
    { id: 'privacy-authorities', title: 'privacyAuthoritiesTitle', body: 'privacyAuthoritiesBody' },
  ],
  terms: [
    { title: 'termsUseTitle', body: 'termsUseBody' },
    { title: 'termsAccountTitle', body: 'termsAccountBody' },
    { title: 'termsContentTitle', body: 'termsContentBody' },
    { title: 'termsLimitsTitle', body: 'termsLimitsBody' },
  ],
};
