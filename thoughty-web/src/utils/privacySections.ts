/**
 * The sections of the Privacy Policy (`/privacy`), in the order the page shows them, each by the anchor it is
 * reached at (`/privacy#privacy-hosting`), the same in every language. The help centre links to them by these ids.
 */
export const PRIVACY_SECTION_IDS = [
  'privacy-intro',
  'privacy-data',
  'privacy-device',
  'privacy-hosting',
  'privacy-processors',
  'privacy-retention',
  'privacy-control',
  'privacy-security',
  'privacy-moderation',
  'privacy-authorities',
] as const;

export type PrivacySectionId = (typeof PRIVACY_SECTION_IDS)[number];
