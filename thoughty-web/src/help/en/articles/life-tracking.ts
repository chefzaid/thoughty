import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Track the areas of your life',
  summary: 'Follow the areas of your life, such as Health, Work or Friends, with your own ratings, numbers, durations, yes or no, choices, trends and notes, each day, week, month, quarter or year, see their averages and charts, and keep logs of trips, books or anything else, fill everything due in one check-in, write notes on values and log items in your journal, count the entries of a tag or a person, calculate metrics from others with formulas, and bring your history in from a spreadsheet.',
  route: '/life',
  related: ['life-eras', 'life-goals', 'life-dashboards', 'life-timeline', 'stats-overview', 'quiet-mode', 'download-your-data'],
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
        'Under **Currency for amounts**, pick or type the currency your amounts start with, such as € or CHF: new amount fields and the templates’ amounts use it. Left empty, amounts use $ in English and € in French and Spanish.',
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
        alt: 'The first step of the Life tracking setup: eight templates, from Life basics to The full example, each with its description, its areas and its number of metrics, then Choose the areas myself.',
        caption: 'Start from a template, or from the areas you pick.',
      },
      paragraphs: [
        'The full example is one person’s whole setup, with eleven areas: Life, Health, Work, Passions, Socials, Workout, Finances, Assets, Travels, Activities and Goods, and the logs that go with them, such as Trips, Books and Purchases. Take it whole and trim it, or take only what fits your life.',
        'Trips and books starts you with a Trips log and its bucket list, and logs of festivals and books.',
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
        'Once a metric has values, its type, how often it is tracked and a duration’s unit stay as they are: redefine it to change them. Archive a metric you stop tracking: its values are kept.',
      ],
    },
    {
      heading: 'Share a scale between ratings',
      steps: [
        'On the Life tracking page, under **Scales**, press **Add a scale**.',
        'Type a **Name**, choose the **Lowest score** and the **Highest score**, write a word for each score if you like, and press **Add scale**.',
        'In a rating’s form, pick the scale under **Scale**.',
      ],
      screenshot: {
        id: 'life-tracking-scales',
        alt: 'The Scales section with two scales, Quality and Stress, each from 1 to 5 with a word for each score and followed by one metric, with edit and delete buttons.',
        caption: 'Scales your ratings share.',
      },
      paragraphs: [
        'A rating that follows a scale takes its scores and words. Edit the scale and every rating that follows it changes with it; a change that would leave out a score already recorded is refused. Delete a scale and its ratings keep its scores and words as their own.',
        'Templates add the scales their ratings use, such as Quality or Stress, to your scales.',
      ],
    },
    {
      heading: 'Fill in the grid',
      paragraphs: [
        'Each metric has a grid that follows how often it is tracked. Daily metrics share a grid of one month, a row per day, with buttons to go to the month before or after. A weekly metric has a row per year and a column per week (weeks start on your first day of the week, Monday unless you or your device say otherwise, in **Profile** › **Time and calendar**); a monthly one a column per month; a quarterly one a column per quarter. Yearly metrics share one row of years. Type a value and move on to save it.',
        'Type a number for a rating, a number or a duration: a duration in hours also takes hours and minutes, such as `7:30` or `7h30`. For the other types, type the word, its start or its number in the list under the grid: `yes` or `no`, `often`, `2` for a choice’s second option, or a trend’s mark, `--`, `-`, `=`, `+` or `++`. A text takes up to 500 characters.',
        'Leave a cell empty when there is no data: that is not zero. Type `n/a` when the period does not apply, such as a job metric in a month without a job.',
        'Move between cells with the arrow keys. Enter saves and goes down, and Escape puts back what was saved. A value that does not fit stays in its cell, marked, with the reason under the grid.',
        'A value on a scale takes a colour: from orange for worse to blue for better, following which way is better for its metric, so better always has the same colour; a metric where neither is better goes from light violet (lower) to dark violet (higher). A bar under each value grows the better (or the higher) it is, so the colours are never needed to read it. The key is above the grids, and the privacy blur hides the colours too.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'The grid of the Happiness metric, with a row for each year from 2024 to 2026 and a column for each month: cells holding scores from 1 to 5 coloured from orange to blue, each with a bar under it, one holding n/a, and the labels of the scale under the grid.',
        caption: 'A monthly rating: empty cells have no data.',
      },
    },
    {
      heading: 'Copy, paste and fill several cells',
      steps: [
        'Click a cell, or reach it with the arrow keys, then hold Shift and press the arrow keys (or Shift+click another cell) to select a block of cells.',
        'Press `Ctrl+C` (`Cmd+C` on a Mac) to copy it: a spreadsheet takes it as rows and columns.',
        'Copy cells in a spreadsheet, click the first cell they go into, and press `Ctrl+V`. A single value pasted into a block fills every cell of it.',
        'To repeat a value, select it with the cells below or to its right and press **Fill down** (`Ctrl+D`) or **Fill right** (`Ctrl+R`); with one row or column selected, the cells above or to the left are copied into it.',
      ],
      screenshot: {
        id: 'life-tracking-paste',
        alt: 'A Mood grid from 2024 to 2026 after pasting two rows from a spreadsheet: four cells of 2025 selected and outlined, then Fill down, Fill right and Undo the paste, 11 values pasted and 1 refused, Mood, May 2025, with why.',
        caption: 'What a paste did, and what it refused, under the grid.',
      },
      paragraphs: [
        'Each cell reads its text as if you had typed it, for its own metric. A value it does not take is refused and listed with why under the grid; the others are saved. An empty cell pasted over a value leaves no data there.',
        'Cells you do not type in, such as a formula’s, a counter’s or a log’s counts, a roll-up or a period outside a metric’s dates, are skipped and counted, and values that fall beyond the grid are left out.',
        'Press **Undo the paste** or **Undo the fill**, or `Ctrl+Z` in a cell, to put back what the last paste or fill changed. A screen reader says how many cells are selected, and what a paste did.',
      ],
    },
    {
      heading: 'Import your history from a spreadsheet',
      steps: [
        'In **Life tracking**, press **Import from a spreadsheet** and choose a CSV or Excel (.xlsx) file.',
        'Check how it is laid out: **Year × month grids** (a row per year and a column per month, one grid per metric under its name), **A row per date** (dates in one column, a metric in each of the others) or **A value per row** (a date, a metric’s name and its value), and which columns hold the dates, names and values.',
        'Under **Into your metrics**, choose the metric each grid, column or name goes into, or **Leave out**. One named like a metric of yours, alone or after its area’s name, is chosen for you.',
        'Read what the import would do, tick **Replace values already recorded** if your spreadsheet should win, and press the import button.',
      ],
      screenshot: {
        id: 'life-tracking-import',
        alt: 'The spreadsheet import: the Mood grid at A2 goes into Mood and the Weight grid at A6 into Weight, with 24 and 12 values; Replace values already recorded is ticked; 35 new values and 1 refused, G4, Mood, June 2024, with why; then Import 35 values.',
        caption: 'Each grid goes into one of your metrics, checked before anything is saved.',
      },
      paragraphs: [
        'The file is read in your browser: only the values you import are sent. Dates can be written as `2025-03-14`, `2025-03`, `2025`, `2025-Q1`, `March 2025` or `14/03/2025`, and Excel’s own dates are read too. A date must say which period it is: a month is enough for a monthly metric, not for a daily one.',
        'Each value is checked as the grid checks it, and so are the metric’s dates; a value given twice keeps the last one. Empty cells are skipped, so an import never clears what you recorded. Periods a counter or a log works out stay as they are.',
        'Press **Undo the import** to put everything back as it was before.',
      ],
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
    {
      heading: 'Track between dates',
      steps: [
        'In an area’s or a metric’s form, under **When it is tracked**, pick **Between dates** and fill in **From**, **Until** or both, or pick **During a life era** and choose the **Life era**.',
        'Press **Save**.',
      ],
      screenshot: {
        id: 'life-tracking-dates',
        alt: 'The When it is tracked part of a metric’s form: During a life era is picked, with the Lisbon years era chosen.',
        caption: 'A metric tracked during a life era.',
      },
      paragraphs: [
        'Periods outside the dates are not missing: the grids show them hatched, without a field, and only the years the dates touch. A metric is tracked only while its area is.',
        'Dates taken from a life era follow it: change the era in your profile and they move with it. If you delete the era, they keep its last dates.',
        'A value already recorded outside the dates is kept, shown hatched, and can still be changed.',
      ],
    },
    {
      heading: 'Redefine a metric',
      steps: [
        'To give a metric with values a new scale, type or frequency, press its **Redefine** button.',
        'Change what you need, and choose the day under **New definition from**.',
        'Press **Redefine**.',
      ],
      screenshot: {
        id: 'life-tracking-redefined',
        alt: 'The grid of Happiness, rated out of 5 since March 2026: the months of 2025 and January and February 2026 show greyed scores out of 10 from the earlier Happiness, and the legend says so.',
        caption: 'The earlier scores, greyed, on their own scale.',
      },
      paragraphs: [
        'The old metric is archived with its values, which keep their own scale and words, and ends the day before. The new one takes its place and can keep its name.',
        'When both are tracked as often, the new grid shows the earlier values greyed, before the day it starts. They are never converted to the new scale.',
      ],
    },
    {
      heading: 'See your scores',
      paragraphs: [
        'Under the grids of an area, **Scores and charts** sums up each metric from the values you recorded: its average over all time, this year and last year, and its lowest and highest values, with when they were reached. A choice shows the option chosen most often; texts have no scores.',
        'Averages leave out the periods with no data and the periods that do not apply. Periods outside a metric’s dates are never counted as missing.',
        'Pick a metric under **Scores of** to see more: its **Best run** and **Worst run** (periods in a row better or worse than its average, or with the better or worse answer for a yes or no), and how many periods hold a value, do not apply or are missing. Then come its scores year by year, and the share of periods at each value, such as 40% of the months rated 4.',
      ],
      screenshot: {
        id: 'life-tracking-scores',
        alt: 'Scores and charts for the Health area: a table of averages for Happiness, Weight, Sleep and Walked outside, all time, in 2026 and in 2025, with the lowest and highest of each, then the scores of Happiness: its average, lowest and highest, best and worst runs, and its values, not applicable and missing periods.',
        caption: 'Each metric’s averages, and one metric in detail.',
      },
    },
    {
      heading: 'Follow a metric over time',
      paragraphs: [
        'Each metric has a chart of its values with its yearly average; daily and weekly metrics are shown month by month. Press **Show as table** to read the same values as a table, which screen readers follow too.',
        'Under **Metrics on the same scale**, the metrics of an area that share a scale, such as all the ratings from 1 to 5, are charted together year by year, one line each, with their own colour, dashes and marker. A redefined metric continues the one it replaces when both are on the same scale and tracked as often; otherwise the earlier one keeps its own scores, shown apart.',
        'The scores are worked out on your device from the values in the grids, so they change as soon as you type. Quiet mode leaves out the counts of values, and the privacy blur blurs the scores and charts.',
      ],
      screenshot: {
        id: 'life-tracking-chart',
        alt: 'The chart of Happiness over time, from January 2024 to April 2026: a line of the monthly scores between 1 and 5 with gaps for the months without data, and a dashed line of the yearly average, with the button Show as table.',
        caption: 'A metric’s values and its yearly average.',
      },
    },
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
    {
      heading: 'Fill in the check-in',
      steps: [
        'On **Life tracking**, press **Check-in**.',
        'Type each value and press `Enter` to go to the next one. Each value saves as soon as you leave it.',
      ],
      screenshot: {
        id: 'life-tracking-check-in',
        alt: 'The check-in on Thursday 14 May: yesterday’s sleep still empty, then today’s sleep and walk outside, this week’s energy and this month’s happiness, each with the words it takes and a button to add a note. Each period offers Copy last period’s values.',
        caption: 'Everything due across your areas, in one place.',
      },
      paragraphs: [
        'The check-in brings together every metric due across your areas: today’s, this week’s, this month’s, this quarter’s and this year’s. Under **Still empty from last time** come the periods just before, left without a value, such as yesterday or last month.',
        'Fields take what the grids take: a number, a word or `n/a` when the period does not apply. Leave a field empty for no data. A period outside a metric’s dates, or its area’s, is never asked for.',
        'To leave a metric out of the check-in, edit it and untick **Ask for it in the check-in**.',
      ],
    },
    {
      heading: 'Get a check-in reminder',
      paragraphs: [
        'At the end of the check-in, under **Reminder**, tick **By email**, **On my devices with reminders on**, or both, and choose the hour. It comes at that hour in your time zone, set in **Profile** › **Time and calendar**.',
        'The reminder only comes on a day a period you track ends without its value: every day for a daily metric, on the last day of your week for a weekly one, on the month’s last day for a monthly one. In quiet mode, it leaves out how many values wait. A device gets it once you turned reminders on for it in **Profile**.',
      ],
    },
    {
      heading: 'Write a note on a value',
      steps: [
        'In the check-in, press **Add a note** under a value; or, on an area’s page, under **Notes**, press **Write a note** and choose the metric and the period.',
        'Write what lay behind the value, then press **Save the note**.',
      ],
      screenshot: {
        id: 'life-tracking-notes',
        alt: 'A Health area’s Notes, two entries about May’s happiness and a week’s energy, and its Entries: the latest entries of the Personal diary and of the walks tag, each with its day and the start of its text.',
        caption: 'Notes on values, and the entries an area shows.',
      },
      paragraphs: [
        'A note is saved as a private entry for today, in the area’s diary if it has one, and stays in your journal. In the journal, the entry links back to its value; on the area’s page, each note opens its entry. **Unlink** takes the link away and keeps the entry.',
      ],
    },
    {
      heading: 'Write a note from the grid',
      steps: [
        'In a grid, click a value or reach it with the arrow keys.',
        'Press `Tab`: under the grid, its notes are listed, with **Write a note**.',
        'Write what lay behind the value, then press **Save the note**.',
      ],
      paragraphs: [
        'A value with notes has a mark in its corner, and a screen reader says it has notes after its name.',
      ],
    },
    {
      heading: 'Count entries with a counter',
      steps: [
        'On an area’s page, press **Add a metric** and choose the type **Counter of entries**.',
        'Under **What it counts**, type tags separated by commas, groups of people, or tick people you mention, then save.',
      ],
      screenshot: {
        id: 'life-tracking-counter',
        alt: 'An Outdoors area: January’s happiness, marked with a note, with its note Walk by the river listed under the grid and Write a note; then Days outside, counting the entries tagged walks or garden, from 2 in January to 9 in April, typed, and 2 in May, counted from the journal.',
        caption: 'A counter counts your entries; a note can be written from any cell.',
      },
      paragraphs: [
        'Each period you wrote in counts your entries carrying one of the tags, mentioning one of the people or someone in one of the groups, zero when none does. These counts are shown greyed in the grid and cannot be typed over; they count in the scores and charts like any value.',
        'A period without any entry, such as a year before you kept a journal, takes a count you type. Locked entries count once you have unlocked them, and sealed time capsules never do. The check-in never asks for a counter, and merging two people keeps their counters counting.',
      ],
    },
    {
      heading: 'Write about a log item',
      steps: [
        'In a log, press the note button of an item: it shows how many entries are about it.',
        'Press **Write about it**, write, then press **Save the note**.',
      ],
      paragraphs: [
        'The entry is a private entry for today, in the area’s diary if it has one. In the journal, it links back to the item; **Unlink** takes the link away and keeps the entry.',
      ],
    },
    {
      heading: 'Catch up and write a reflection',
      steps: [
        'In the check-in, open the earlier periods still empty and fill in what you remember.',
        'To start from last time, press **Copy last period’s values** next to a period: each empty field takes the value of the period before it, to change if needed.',
        'At the end, press **Write a reflection**, change the text of the **Life check-in** template, then press **Save the reflection**.',
      ],
      screenshot: {
        id: 'life-tracking-reflection',
        alt: 'The check-in: two earlier months of happiness still empty, March and February, each with a field and Add a note; then the Reflection, with the Life check-in template’s text ready to fill and Save the reflection.',
        caption: 'Back-fill the months you missed, then end with a reflection.',
      },
      paragraphs: [
        'Earlier periods go back to January of last year, up to 12 for each metric, the latest first. The reflection is a private entry for today, in your default diary, with the template’s tags; it stays listed in today’s check-in, and **Unlink** keeps the entry.',
      ],
    },
    {
      heading: 'Calculate a metric from others',
      steps: [
        'On an area’s page, press **Add a metric**, name it and choose the type **Calculated (formula)**.',
        'In **Formula**, type an opening bracket, [, to list the area’s metrics and take one with the arrow keys and Enter (or Tab), or type the start of a function. Combine them with + - * / and parentheses: `ratio([Savings], [Income]) * 100`.',
        'Check the latest values under **With your values so far**, then save.',
      ],
      screenshot: {
        id: 'life-tracking-formula',
        alt: 'The form of a new metric, Savings rate, calculated in %: its formula ratio([Savings], [Income]) * 100 being typed, with the list of the area’s metrics open, and under it the latest months worked out, from 18.33 % in May down to 14.29 % in February.',
        caption: 'Type [ to pick a metric; the result shows as you type.',
      },
      paragraphs: [
        'The functions are sum, average, min, max, count and last, which also read a metric tracked more often as all its values of the period (the latest balance of a year: `last([Bank accounts])`), ratio, change (since the period before), previous, running (a running total), round and abs. **Functions**, under the field, says what each one does.',
        'If something is wrong, the field says what and at which character, as you type: a metric the area does not have, a parenthesis missing, a choice or a text (they have no number), or a metric tracked more often read outside one of those functions.',
      ],
    },
    {
      heading: 'Read calculated values',
      paragraphs: [
        'A calculated metric works its values out from the metrics it reads, in each period one of them has a value: you never type them, and they change as soon as a value they read does. They are shown greyed in the grid, count in the scores and charts like any number, and the check-in never asks for them.',
        'A period without a value, or not applicable, gives no value, except inside sum, average, min, max, count and last, which leave it out; a division by zero gives none either.',
        'A formula reads the metrics of any of your areas (see below). A metric a formula reads keeps its type, how often it is tracked and its roll-up, and cannot be deleted, until the formula stops reading it; and a formula never reads itself, even through another one. The full example and Finances basics come with formulas: lean mass, weight change, savings rate, the year’s savings and net worth.',
      ],
      screenshot: {
        id: 'life-tracking-calculated',
        alt: 'A Finances area’s grids: Income and Savings typed each month from January to May, then Savings rate (%), greyed and coloured, worked out from them: 15.79, 14.29, 17.5, 17.5 and 18.33.',
        caption: 'A formula’s values follow the ones it reads.',
      },
    },
    {
      heading: 'Roll daily and weekly values up',
      steps: [
        'Edit a daily or weekly metric that holds numbers (or add one), and choose how its values add up under **Roll-up into months and years**: **Average**, **Sum**, **Lowest**, **Highest**, **Latest** or **Count of values**.',
        'Save: the area’s page shows the roll-up by month in a grid of its own, and by year among the yearly metrics, read-only, greyed and scored like any metric.',
      ],
      screenshot: {
        id: 'life-tracking-rollup',
        alt: 'A Health area’s grid Steps: sum by month for 2026, greyed: 242025 in January, 228210 in February, 268190 in March, 266475 in April and 120130 so far in May, the later months empty.',
        caption: 'Each month adds up the days it holds.',
      },
      paragraphs: [
        'A week counts in the month and year of its fourth day, as the grids count it. A month without any value has none, except a count, which is zero.',
        'A formula tracked less often reads a metric that rolls up on its own, as its roll-up of the period: `[Steps] / 1000` in a monthly formula is the month’s steps in thousands. While a formula reads it so, the metric keeps its roll-up.',
      ],
    },
    {
      heading: 'Feed a metric from a log',
      steps: [
        'Add a metric to any area and choose the type **From a log**, with how often it counts.',
        'Under **Log**, choose one of your logs, in this area or another (another area’s is named after it, such as Travels › Trips). Under **In each period**, keep **Count the items** or add up one of its number or amount fields.',
        'Save: each period shows how many of the log’s items began in it, or the sum of their field, from the items done or under way.',
      ],
      screenshot: {
        id: 'life-tracking-log-metric',
        alt: 'A Finances area’s yearly grid: Travels ($) is 1150 in 2024, typed by hand, then 2020 in 2025 and 420 in 2026, greyed, added up from the Expenses of the Trips log of Travels, as the legend under it says.',
        caption: 'A year with trips adds up their expenses.',
      },
      paragraphs: [
        'Wishes, plans, items given up and items without a day are left out. A period without any item in the log takes a value you type, such as a year before you kept the log; the check-in never asks for a metric fed by a log.',
        'A log, or a field, that feeds a metric stays until the metric reads something else or is deleted. The full example’s Finances has its yearly Travels and Goods fed by the Trips and Purchases logs, when you add them with Travels and Goods.',
      ],
    },
    {
      heading: 'Read another area’s metrics in a formula',
      paragraphs: [
        'A formula reads any of your areas’ metrics: name another area’s after its area, such as `[Finances › Savings] / [Steps]`, or type [ to list them, the area’s own first.',
        'Its values are worked out on the area’s page from what it reads, wherever it is. An area whose metrics another area’s formula reads, or whose logs feed another area’s metric, cannot be deleted until those stop reading it; and no formula reads itself, even through other areas.',
      ],
    },
    {
      heading: 'Show an area’s entries',
      paragraphs: [
        'On an area’s page, under **Entries**, press **Choose the diary and tags**, then pick a diary, tags separated by commas, or both. The area then shows your latest entries in that diary or with any of these tags, next to its metrics, each opening in the journal.',
        'Locked entries and sealed time capsules are left out, and the entries follow the privacy blur.',
      ],
    },
  ],
  tips: [
    'On **Add from a template**, **Template files** saves an area or your whole setup as a file without any value, to share, and **Add from a template file** adds a file you are given, by name, with **Undo** after.',
    'At the bottom of **Life tracking**, **Export** downloads everything or one area: **Values (CSV)** in a layout the spreadsheet import reads back, **Log items (CSV)**, or **Everything (JSON)** with your areas, metrics and logs. Calculated and counted values are left out, since they follow from the others.',
    'Templates are written in the app’s language when you add them. Their money metrics use $ in English and € in French and Spanish: change the unit in the metric if you use another currency.',
    'Your values follow the privacy blur, and they are in your data download.',
  ],
  limits: [
    'You can have up to 50 areas, 20 sub-areas and 100 metrics in each area, and 50 scales.',
    'Each area holds up to 20 logs, each with up to 30 fields and 5,000 items.',
    'A value or a log item holds up to 20 notes, an entry is a note on up to 20 values and items, and an area shows the entries of one diary and up to 10 tags.',
    'A counter counts the entries of up to 10 tags, 20 people and 5 groups, and a day’s check-in keeps up to 20 reflections.',
    'A formula holds up to 1,000 characters once the metrics’ names are counted as their numbers.',
    'A spreadsheet to import is up to 5 MB, and one import records up to 10,000 values; a paste, a fill or an import can be undone until you leave the page.',
  ],
};

export default article;
