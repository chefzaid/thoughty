import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'places',
  category: 'writing',
  title: 'Add a place to an entry',
  summary: 'Add a place to an entry, typed or from your device’s location when you ask, and keep it private.',
  route: '/profile',
  related: ['composer', 'export-entries', 'make-a-book', 'import-day-one', 'privacy-blur'],
  sections: [
    {
      heading: 'Turn places on',
      steps: [
        'Open **Profile** › **Appearance**.',
        'Turn on **Places on entries**.',
        'Press **Save Changes**. The composer and the entry editor now have a **Place** field.',
      ],
    },
    {
      heading: 'Add a place',
      steps: [
        'In the composer, type the place in **Place**, such as a town, a café or a trail, up to 200 characters.',
        'Or press **Use my location**: your browser asks once whether Thoughty may know where you are, then adds the coordinates beside the name. **Remove coordinates** takes them off.',
        'Save the entry. Its card in the journal shows the place.',
      ],
      screenshot: {
        id: 'entry-place',
        alt: 'The composer with the Place field filled in with The old lighthouse, under the mood, next to the Use my location button.',
        caption: 'A place, typed in the composer.',
      },
      paragraphs: [
        'Your device’s position is read only when you press **Use my location**, never otherwise. If access is refused or the position cannot be found, the field says so and you can still type the place.',
      ],
    },
  ],
  tips: [
    'Entries imported from Day One and Journey keep their places. The editor shows the field for an entry that has one, even with the setting off, so you can change or clear it.',
    'A sealed time capsule keeps its place hidden with the rest, and shows it once it opens.',
  ],
  limits: [
    'A place is private. It never shows in the feed or through a private share link, and cloud sync and exports leave it out, except a JSON export made with **Include places**. A book prints it only with **Show entry places** ticked.',
    'The place in the composer stays on this device, like its date and time: it is not part of the draft your other devices offer.',
    'There is no map or weather.',
  ],
};

export default article;
