import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'memoir',
  category: 'books-and-memoir',
  title: 'Write your memoir, one question a week',
  summary: 'Answer a question a week about your life, chapter by chapter, and turn the answers into a book.',
  route: '/memoir',
  related: ['memoir-answers', 'simple-memoir', 'book-sources', 'life-eras'],
  sections: [
    {
      heading: 'Start your memoir',
      steps: [
        'Open **Journaling** › **Memoir**.',
        'Under **Where should your answers go?**, choose **A new private diary** and give it a **Diary name**, or pick one of your diaries.',
        'Pick the day of the week under **New question every**, and whether to **Email me each week’s question**.',
        'Under **Themes to add**, tick the themes that belong to your life, such as Parenthood or Migration. None is on by default.',
        'Press **Start my memoir**.',
      ],
    },
    {
      heading: 'This week’s question',
      paragraphs: [
        'Each week a new question arrives at 9:00 in your time zone, on the day you chose. It waits on the Memoir page, and by email if you asked for it.',
      ],
      steps: [
        '**Answer** opens the answer form under the question.',
        '**Not this week** sets the question aside: it comes back in four weeks, and the next one is offered at once.',
        '**Skip this question** moves on: it comes round again only after all the others.',
      ],
      screenshot: {
        id: 'memoir-week',
        alt: 'This week’s question, in the Childhood chapter: what the home you grew up in looked, sounded and smelled like, with the day of the next question and the Answer, Not this week and Skip this question buttons.',
        caption: 'This week’s question, and what you can do with it.',
      },
    },
    {
      heading: 'Any question, any time',
      paragraphs: [
        '**All questions** lists every question by life chapter: childhood, growing up, family, love and friendship, work, places and lessons, plus the themes you added. Answer any of them, in any order.',
        '**Your progress** counts the questions answered, the words, an estimate of the book’s pages and the chapters started. **Turn my memoir into a book** opens the book converter on your memoir.',
      ],
    },
  ],
  tips: [
    'Answers are private entries in your memoir diary, tagged by chapter, so they show in your journal like any entry.',
    'Under **Memoir settings**, change the day, the email or the themes, **Pause weekly questions**, or **Stop the memoir**. Stopping keeps every answer.',
  ],
  limits: [
    'The weekly email goes only to a verified address.',
    'Leaving a theme out takes its questions off the list; the answers you wrote stay in your memoir diary.',
  ],
};

export default article;
