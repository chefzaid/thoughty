import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-files',
  category: 'import-and-export',
  title: 'Import entries from a file',
  summary: 'Bring in entries from a text, JSON or Markdown file, or Thoughty’s own CSV export or Markdown archive, and see the duplicates before anything is saved.',
  route: '/import-export?section=import',
  related: ['export-entries', 'import-day-one', 'import-daily-notes', 'cloud-sync', 'import-problems', 'shared-diaries', 'also-in-other-diaries'],
  sections: [
    {
      heading: 'Import a file',
      steps: [
        'In the journal, pick the diary the entries should go into.',
        'Open **Data** › **Import/Export** and press **Import**.',
        'Press **Choose File** and pick a `.txt`, `.json` or `.md` file, a `.csv` file Thoughty exported, or the `.zip` Markdown archive Thoughty exported. Its format is recognized on its own.',
        'Read the **Preview Summary**: the entries found, the duplicates of entries you already have and, for an archive, the files to attach. Keep **Skip duplicate entries** ticked to leave the duplicates out.',
        'Press **Import Entries**.',
      ],
      screenshot: {
        id: 'import-preview',
        alt: 'The Import section for the Personal diary with the files it takes, a link to what each import brings back and its Choose File button, and a Preview Summary of 6 entries found and 2 duplicates found, Skip duplicate entries ticked and the Import Entries button.',
        caption: 'Nothing is saved until you press Import Entries.',
      },
    },
    {
      heading: 'Bring back a Thoughty export whole',
      paragraphs: [
        'Thoughty imports every export it makes as a file. The CSV export comes back with each entry’s date, time, title, mood and feelings, diary and other diaries, tags, visibility (when it was exported), favourite and archived marks, format and text, its task lists included. Only Thoughty’s own CSV file is read: a CSV file from elsewhere is refused, as its first line is not the header Thoughty writes.',
        'The **Markdown folder with attachments (.zip)** comes back with all that and the entries’ files: pictures, recordings with their transcripts, videos and documents are attached to their entries again, and a picture the text placed is placed again. A file of a type Thoughty does not keep, or over the size limit for its type, is left out, and the summary counts it.',
      ],
    },
    {
      heading: 'Match the layout of a text file',
      paragraphs: [
        'A text file needs to say where each entry starts, its date and its tags. Under **Format Settings**, set the **Date Format**, the separators, the tag brackets and where **Entry titles** go to match your file, then press **Save Format Settings**. A Text export uses the same layout, so a file exported from Thoughty imports as it is.',
      ],
    },
  ],
  tips: [
    'You can import into a diary shared with you: the entries you import are yours, and start private.',
    'A JSON export from Thoughty brings entries back with their dates, tags and format.',
    'A Thoughty export brings an entry back into the other diaries it was shown in, making any diary you lack; the summary says how many.',
    'An archive opened and saved again in another app still imports, as long as each entry keeps its front matter.',
  ],
  limits: [
    'A file can be up to 5 MB, and a Markdown archive (.zip) up to 50 MB (an admin may set it lower). Export one diary at a time for a larger journal.',
    'Only the Markdown archive brings files: from a text, JSON, Markdown or CSV file, an entry that placed a picture keeps the picture’s description.',
    'No file says who an entry was shared with, when a time capsule opens or who wrote an entry of a shared diary: an imported entry shared with selected people comes back private, a sealed one comes back open, and every entry you import is yours.',
    'Places come back from a JSON export only, and only when it was made with **Include places**.',
    'If the file is refused, the page says why and keeps the preview, so you can try again.',
  ],
};

export default article;
