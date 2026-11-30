import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'cloud-sync',
  category: 'import-and-export',
  title: 'Sync with Google Drive, OneDrive or Dropbox',
  summary: 'Send exports to your cloud storage, on demand or on a schedule, and import files from it.',
  route: '/import-export',
  related: ['export-entries', 'import-files', 'book-versions', 'feature-turned-off'],
  sections: [
    {
      heading: 'Connect a cloud service',
      steps: [
        'Open **Profile** and find **Cloud Providers**.',
        'Press **Connect** beside Google Drive, OneDrive or Dropbox, and allow Thoughty on the service’s own page.',
      ],
    },
    {
      heading: 'Upload now, or on a schedule',
      steps: [
        'In the journal, pick the diary to sync, or **All Diaries**, then open **Data** › **Import/Export**.',
        'Under **Cloud Sync**, on the card of a connected service, choose the **Format** and press **Upload Export**.',
        'Under **Scheduled Sync**, choose the **Frequency** (every 6 or 12 hours, daily or weekly) and the format, then press **Enable Schedule**.',
        '**Sync Now** syncs at once. **Disable Schedule** stops the schedule.',
      ],
      screenshot: {
        id: 'cloud-sync',
        alt: 'The Google Drive card with its Upload Export button, and under Scheduled Sync: Scheduled sync is active, the last and next sync times, a daily frequency in JSON with visibility included, and the Enable Schedule, Disable Schedule and Sync Now buttons.',
        caption: 'Google Drive, synced each day as JSON.',
      },
      paragraphs: [
        'A scheduled sync is skipped when nothing changed since the last one. The file is named after the diary and your own day.',
      ],
    },
    {
      heading: 'Import from the cloud',
      paragraphs: [
        'Under **Import**, **Import from Cloud** lists the files of a connected service: pick one to import its entries, as you would a file from your device.',
      ],
    },
  ],
  tips: [
    'A book can be uploaded straight to a connected service with **Upload Book**.',
  ],
  limits: [
    'Cloud uploads are Text, JSON or Markdown files.',
    'A service your server is not set up for cannot be connected, and says so.',
    'The server can turn cloud sync off. Your connections and schedules are kept, and syncing starts again when it is back.',
  ],
};

export default article;
