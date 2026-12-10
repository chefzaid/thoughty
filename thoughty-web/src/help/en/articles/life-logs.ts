import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-logs',
  category: 'stats-and-moods',
  title: 'Keep logs of trips, books and anything else',
  summary: 'Keep logs of trips, books, workouts or anything else, each item with its days, status, tags and fields; see them as a table, cards, a calendar, a timeline or records, sort, search and filter them, repeat them, and count them by month.',
  route: '/life',
  related: ['life-tracking', 'life-dashboards', 'life-timeline', 'tags'],
  sections: [
    {
      heading: 'Keep a log',
      steps: [
        'Under the scores of an area, in **Logs**, press **New log**, give it a name, such as Trips or Books, and an emoji if you like, then press **Add the log**.',
        'Press **Settings**, then **Add a field** for each thing its items hold: a text, a number, an amount of money, a rating, a yes or no, a choice, a date or a link.',
        'Press **Add an item** to add one: its title, its status, the day it happened (and its last day, if it lasted) and its fields.',
      ],
      screenshot: {
        id: 'life-tracking-logs',
        alt: 'A Trips log as a table: Lisbon, Marrakesh, Florence, Montreal, Naxos and Porto, each with its days, its status, its country, region, company, expenses and rating, then Lake Como planned and a wish for Japan, under the buttons Table, Cards and By month and the menus Show and Group by.',
        caption: 'A log of trips, with a plan and a wish.',
      },
      paragraphs: [
        'An item moves from **Wishlist** to **Planned**, **In progress** and **Done**, or is **Abandoned**. Show only your wishlist under **Show**, and group it by a choice, such as a region, under **Group by**, for a bucket list by region. Once a wish happens, change its status to Done and give it its day.',
        'Show the items as a **Table** or as **Cards**. Links open in a new tab.',
        'Show them on a **Calendar**, a month at a time, each item on every day it covered; press one to change it.',
        'Or on a **Timeline**: a band for each year, each item a bar from its first day to its last.',
        'Under **Sort by**, put them newest or oldest first, by title, by status, or by any field: numbers and ratings highest first, words from A to Z, dates earliest first.',
        'Type in **Search** to keep the items whose title, words or choices hold every word you type, whatever the case and accents.',
        'Each log opens as you left it on this device: the same view, sort, status and grouping.',
        'Under **Only**, keep the items holding one value of a choice or yes or no field, such as Europe in a Region field.',
        'Give an item **Tags**, the same as your journal’s: they show under its title and **Search** finds them.',
        'Choose **Records** to see the best and the latest of a number, an amount or a rating, with their days and the change since the first: under **Best of**, pick the field, such as the load of a Lifts log or its volume (sets × reps × load), and under **For each**, a words or choice field, such as the exercise, or **The whole log**.',
        'For an item that comes back, such as a subscription or a weekly session, choose **Every week**, **Every month** or **Every year** under **Repeats**, and a last day under **Until (optional)** if it ends. A copy with the same fields is added on each day it falls on, up to today; a copy you delete is not added again.',
        'Rather than starting from nothing, after **New log** choose one under **Or start from a ready-made log** (trips, books, films, workout sessions, events, appointments…) and press **Add this log**: it comes with its fields, in your language, for you to change.',
        'Once items fill a field, its type stays as it is; its name and options can still change, and renaming an option keeps the items that chose it.',
      ],
    },
    {
      heading: 'Count a log by month',
      paragraphs: [
        'Press **By month** to see how many items happened each month of each year, with each year’s total, each month’s total and its average a year. Under **Count**, pick a number or an amount instead, such as Expenses, to see their totals, such as travel spending per year.',
        'Only the items done or in progress count, in the month they began. Wishes, plans and items given up are left out.',
      ],
      screenshot: {
        id: 'life-tracking-log-matrix',
        alt: 'The Trips log by month and year: a row for 2026, 2025 and 2024 with the number of trips each month and a total, then the totals of each month and the average a year.',
        caption: 'Trips counted by month and year.',
      },
    },
  ],
};

export default article;
