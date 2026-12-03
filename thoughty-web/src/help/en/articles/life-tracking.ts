import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Track the areas of your life',
  summary: 'Follow the areas of your life, such as Health, Work or Friends, with your own ratings and numbers each month or year.',
  route: '/life',
  related: ['life-eras', 'stats-overview', 'quiet-mode', 'download-your-data'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'Open **Profile** and go to **Appearance**.',
        'Turn on **Life tracking**, then press **Save Changes**.',
        'Open **Insights** › **Life tracking**.',
      ],
      paragraphs: [
        'Turning it off hides it again and keeps everything you recorded.',
      ],
    },
    {
      heading: 'Add your areas',
      steps: [
        'Press **Add an area**, type a **Name**, and if you like an **Emoji**, an **Accent colour** and a **Description**.',
        'Press **Add area**.',
        'Move an area by dragging it, or with the up and down arrow keys on its handle.',
      ],
      screenshot: {
        id: 'life-tracking-areas',
        alt: 'The Life tracking page with three areas, Health, Work and Friends, each with its emoji, description, number of metrics and edit, archive and delete buttons.',
        caption: 'Your areas, in your order.',
      },
      paragraphs: [
        'Archive an area to put it away with its metrics and values, or delete it to remove them for good. **Sub-areas** group the metrics of an area, such as Dating, Friends and Family.',
      ],
    },
    {
      heading: 'Choose what to track',
      steps: [
        'Open an area and press **Add a metric**.',
        'Pick a **Rating**, on a scale from 1 to 5 unless you choose another, with a label for each score if you like, or a **Number**, with a **Unit** and an optional lowest and highest value.',
        'Choose whether it is **Monthly** or **Yearly**, which way is better, and write a **Help text (optional)** saying what each score means.',
        'Press **Add metric**.',
      ],
      paragraphs: [
        'Once a metric has values, its type and how often it is tracked stay as they are. Archive a metric you stop tracking: its values are kept.',
      ],
    },
    {
      heading: 'Fill in the grid',
      paragraphs: [
        'Each monthly metric has a grid with a row per year and a column per month; yearly metrics share one row of years. Type a value and move on to save it.',
        'Leave a cell empty when there is no data: that is not zero. Type `n/a` when the period does not apply, such as a job metric in a month without a job.',
        'Move between cells with the arrow keys. Enter saves and goes down, and Escape puts back what was saved. A value that does not fit stays in its cell, marked, with the reason under the grid.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'The grid of the Happiness metric, with a row for each year from 2024 to 2026 and a column for each month, some cells holding scores from 1 to 5, one holding n/a, and the labels of the scale under it.',
        caption: 'A monthly rating: empty cells have no data.',
      },
    },
  ],
  tips: [
    'Your values follow the privacy blur, and they are in your data download.',
  ],
  limits: [
    'You can have up to 50 areas, 20 sub-areas and 100 metrics in each area.',
    'Ratings and numbers, monthly or yearly, come first; other types, check-ins and charts come later.',
  ],
};

export default article;
