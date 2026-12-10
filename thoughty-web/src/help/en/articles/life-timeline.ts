import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-timeline',
  category: 'stats-and-moods',
  title: 'Your life on a timeline: life events, eras and states',
  summary: 'Mark entries as life events, give life eras an area and a state such as In a relationship, see them with your log items and scores on a timeline you zoom from your whole life down to a month, list each year’s achievements and misfortunes, set a year’s hopes and intentions and see how it went, and measure the share of a period spent in a state with a formula.',
  route: '/life',
  related: ['life-tracking', 'life-eras', 'life-dashboards', 'quiet-mode'],
  sections: [
    {
      heading: 'Mark an entry as a life event',
      steps: [
        'In the journal, open an entry’s **More actions** menu and choose **Mark as a life event**.',
        'Under **Area**, choose the area it belongs to, or **No area**.',
        'Under **How it weighed**, choose from **Very hard** to **Very good**, then press **Mark it**.',
      ],
      paragraphs: [
        'The entry stays as it is: its day, title, words and photos are the event’s. It shows a **Life event** badge, which opens your life timeline. Choose **Change the life event** in the same menu to change its area or how it weighed, or **Take the mark off**.',
      ],
      screenshot: {
        id: 'life-event-mark',
        alt: 'The Mark as a life event dialog for an entry, with Socials chosen as its area and Very good chosen for how it weighed.',
        caption: 'Marking an entry as a life event.',
      },
    },
    {
      heading: 'Explore your life timeline',
      steps: [
        'Open **Insights** › **Life tracking** and press **Life timeline**.',
        'It opens on your whole life. Press a decade or a year under the line, or **Zoom in**, to see a decade, a year, then a month of days; **Zoom out**, **Earlier** and **Later** move around.',
        'Press a life event’s mark to open its card, with its words, photos and **Open the entry**. Under **Area**, choose one area to see only its eras, events, items and score.',
        'Press **Show as list** for the same things as a table in date order, with the scores of the period.',
      ],
      paragraphs: [
        'Life eras are bands, striped when they name a state. The line is your life score, or the area’s score, year by year or month by month. Marks show life events, ▲ good and ▼ hard, doubled when very; ticks are log items done or under way.',
      ],
      screenshot: {
        id: 'life-timeline-year',
        alt: 'The life timeline for one year: a job and a relationship as bands, the life score as a line, four life events marked good or hard, and two trips.',
        caption: 'A year on the life timeline.',
      },
    },
    {
      heading: 'Write an achievement or a misfortune',
      steps: [
        'In the journal, choose **Achievement** or **Misfortune** under **Entry template**.',
        'Under **Life event**, change **How it weighed** or choose its **Area** if you like, then write and save the entry.',
      ],
      paragraphs: [
        'The entry is marked as a life event as soon as it is saved. Press **Don’t mark it** to save it as an ordinary entry. A time capsule is never marked while sealed.',
      ],
    },
    {
      heading: 'See each year’s achievements and misfortunes',
      paragraphs: [
        'Under the timeline, **Achievements and misfortunes** lists the year’s life events that went well and those that were hard, with their area; choose another **Year** when the timeline shows a decade or more.',
        'Each area’s page lists its own under **Life events**.',
      ],
    },
    {
      heading: 'Set your hopes and intentions for a year',
      steps: [
        'Open **Insights** › **Life tracking** and press **Year outlook**.',
        'For **Life as a whole** and each area, choose a **Hoped score** out of 10 and write your **Intentions**, then press **Save the outlook**.',
        'Press **Earlier year**, **Later year** or **This year** to see another year.',
      ],
      paragraphs: [
        'Along the way, a table shows each hope beside the year’s score so far, and once the year is over, beside the score it got. A score within half a point of the hope meets it. Below it are the year’s achievements and misfortunes.',
        'Leave a hope and the intentions empty, then save, to take that outlook away.',
      ],
    },
    {
      heading: 'Give a life era an area and a state',
      steps: [
        'Open **Profile** › **Life eras** and add or edit an era.',
        'Under **Area in Life tracking**, choose the area, then type its **State**, such as In a relationship, Employed or Injured.',
        'Press **Add era** or **Save changes**.',
      ],
      paragraphs: [
        'The area’s charts, on its page and on your dashboards, show its states and your eras of no area (such as University) as bands and its life events as marks, also said in each chart’s description and under its table. A state is typed once and offered again for the next era.',
        'In a formula, `share("In a relationship")` is the share of each period spent in that state, from 0 to 1, from every era naming it. `round(share("In a relationship") * 12, 1)` in a yearly formula gives the months spent together each year; the current period counts as far as it has gone.',
      ],
    },
    {
      heading: 'Mark a moment in one metric’s cell',
      paragraphs: [
        'When a life event would be too broad, type `|` after a value in an area’s grid, with a few words if you like: `2 | breakup` in a month of Love life. The marker is saved with the value and shows in the cell as you typed it.',
        'The metric’s chart draws each marker as a dashed line in the middle of its period, also said in the chart’s description and under its table. Type the value alone to take the marker off. A marker always goes beside a value or n/a, and holds up to 100 characters.',
      ],
    },
  ],
  tips: [
    'Every mark on the timeline is a button, and every date under it zooms in, so the timeline works from the keyboard.',
    'Mark a breakup, a move or a new job: they show on the area’s charts right where its scores changed.',
  ],
  limits: [
    'You can mark 2,000 entries as life events. Sealed time capsules cannot be marked, and locked entries show only while unlocked.',
    'Today is your day in your time zone (**Profile** › **Time and calendar**).',
    'Quiet mode leaves out how many things the timeline shows. The privacy blur hides the events’ words and photos, the eras’ names, the items and the scores.',
  ],
};

export default article;
