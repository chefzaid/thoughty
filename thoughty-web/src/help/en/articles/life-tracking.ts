import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Track the areas of your life',
  summary: 'Follow the areas of your life, such as Health, Work or Friends, with your own ratings, numbers, durations, yes or no, choices, trends and notes, each day, week, month, quarter or year.',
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
      heading: 'Start from a template',
      steps: [
        'The first time you open **Life tracking**, pick a template, such as Life basics, Work basics or The full example, or pick **Choose the areas myself** and tick the areas you want.',
        'Press **Next: choose the metrics**.',
      ],
      screenshot: {
        id: 'life-tracking-start',
        alt: 'The first step of the Life tracking setup: seven templates, from Life basics to The full example, each with its description, its areas and its number of metrics, then Choose the areas myself.',
        caption: 'Start from a template, or from the areas you pick.',
      },
      paragraphs: [
        'The full example is one person’s whole setup, with eight areas: Life, Health, Work, Passions, Socials, Workout, Finances and Assets. Take it whole and trim it, or take only what fits your life.',
      ],
    },
    {
      heading: 'Choose the metrics and start',
      steps: [
        'Untick the metrics you do not want. Each one says what it is: its type, how often it is tracked and which way is better.',
        'To track something of your own, type its name under **Your own metric**, pick a rating from 1 to 5 or a number, monthly or yearly, and press **Add**.',
        'Press **Start tracking**.',
      ],
      screenshot: {
        id: 'life-tracking-pick-metrics',
        alt: 'The Life area in the setup: Happiness and General ticked, the other Outlook ratings left out, and Gratitude, a metric of the writer’s own, ticked, with a field to add another.',
        caption: 'A template’s metrics, with one of your own.',
      },
      paragraphs: [
        'A message says what was added. Press **Undo** to take it back: everything the template added goes, except metrics you have recorded values in since.',
        'Later, press **Add from a template** at the top of Life tracking to add more. A template never changes what you have: an area or a metric with the same name is kept as it is, and only what is missing is added.',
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
        'Pick its **Type**: a **Rating** on a scale from 1 to 5 unless you choose another, with a label for each score if you like; a **Number**, with a **Unit** and an optional lowest and highest value; a **Duration**, **Counted in** minutes, hours, days, weeks, months or years; **Yes or no**; a **Choice** among **Options** you write; **How often**, from Never to Many; a **Trend**, from `--` (much worse than before) to `++` (much better); or a **Text**, a few words for each period.',
        'Choose whether it is **Daily**, **Weekly**, **Monthly**, **Quarterly** or **Yearly**, which way is better, and write a **Help text (optional)** saying what each value means.',
        'Press **Add metric**.',
      ],
      screenshot: {
        id: 'life-tracking-choice',
        alt: 'The form of a weekly Choice metric named Company, with its four options, Alone, Partner, Friends and Family, each with a button to remove it, and Add an option under them.',
        caption: 'A choice, with options of your own.',
      },
      paragraphs: [
        'Renaming an option keeps the values recorded with it. An option in use cannot be removed until its values are changed.',
        'Once a metric has values, its type, how often it is tracked and a duration’s unit stay as they are. Archive a metric you stop tracking: its values are kept.',
      ],
    },
    {
      heading: 'Fill in the grid',
      paragraphs: [
        'Each metric has a grid that follows how often it is tracked. Daily metrics share a grid of one month, a row per day, with buttons to go to the month before or after. A weekly metric has a row per year and a column per week (weeks start on Monday); a monthly one a column per month; a quarterly one a column per quarter. Yearly metrics share one row of years. Type a value and move on to save it.',
        'Type a number for a rating, a number or a duration: a duration in hours also takes hours and minutes, such as `7:30` or `7h30`. For the other types, type the word, its start or its number in the list under the grid: `yes` or `no`, `often`, `2` for a choice’s second option, or a trend’s mark, `--`, `-`, `=`, `+` or `++`. A text takes up to 500 characters.',
        'Leave a cell empty when there is no data: that is not zero. Type `n/a` when the period does not apply, such as a job metric in a month without a job.',
        'Move between cells with the arrow keys. Enter saves and goes down, and Escape puts back what was saved. A value that does not fit stays in its cell, marked, with the reason under the grid.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'The grid of the Happiness metric, with a row for each year from 2024 to 2026 and a column for each month, some cells holding scores from 1 to 5, one holding n/a, and the labels of the scale under it.',
        caption: 'A monthly rating: empty cells have no data.',
      },
    },
    {
      heading: 'Track something every day',
      paragraphs: [
        'Daily metrics, such as hours slept or a walk outside, are filled one month at a time: a day’s values across, a metric’s down. Today’s row is there to fill once the day is done.',
      ],
      screenshot: {
        id: 'life-tracking-daily',
        alt: 'The daily grid of May 2026 with two metrics, Sleep in hours and Walked outside: the first thirteen days hold hours such as 7:30 and Yes or No, and the 14th is still empty.',
        caption: 'Daily metrics, a month at a time.',
      },
    },
  ],
  tips: [
    'Templates are written in the app’s language when you add them. Their money metrics use $ in English and € in French and Spanish: change the unit in the metric if you use another currency.',
    'Your values follow the privacy blur, and they are in your data download.',
  ],
  limits: [
    'You can have up to 50 areas, 20 sub-areas and 100 metrics in each area.',
    'Scales shared between metrics, start and end dates, redefining a metric, check-ins and charts come later.',
  ],
};

export default article;
