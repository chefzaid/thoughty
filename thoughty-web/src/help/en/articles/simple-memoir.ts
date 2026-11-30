import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'simple-memoir',
  category: 'books-and-memoir',
  title: 'Simple mode, for someone who only answers',
  summary: 'One large question and one large button, for a grandparent or anyone who just wants to tell their story.',
  route: '/memoir/simple',
  related: ['memoir', 'memoir-answers'],
  sections: [
    {
      heading: 'Open simple mode',
      steps: [
        'On the Memoir page, find the **Simple mode** card and press **Open simple mode**.',
        'To land there every time, tick **Open in simple mode when signing in and from the weekly email**.',
      ],
      paragraphs: [
        'Simple mode shows only the question, in large text, and one button. There is no menu, no footer and nothing else to find.',
      ],
    },
    {
      heading: 'Answer',
      steps: [
        'Press **Record my answer** and speak. Press **Stop recording** when done.',
        'Press **Listen to your answer** to hear it, **Record again** to start over, or **Save my answer**.',
        'A thank-you says the answer is saved and when the next question comes.',
      ],
      screenshot: {
        id: 'simple-memoir',
        alt: 'Simple mode: Your memoir, Childhood, the question about the home you grew up in, in very large text, a large Record my answer button, and the Open the full app link.',
        caption: 'Simple mode: the question and a single button.',
      },
    },
  ],
  tips: [
    'Where the browser cannot record or the microphone is refused, a large text field takes the button’s place.',
    'After answering an older question, **Answer this week’s question** offers the week’s own.',
  ],
  limits: [
    'A recorded answer is kept as a recording, without text. In the journal, **Transcribe audio** on it can turn it into text.',
    'Stopping the memoir turns simple mode off.',
  ],
};

export default article;
