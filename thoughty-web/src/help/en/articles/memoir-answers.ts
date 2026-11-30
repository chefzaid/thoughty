import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'memoir-answers',
  category: 'books-and-memoir',
  title: 'Answer by voice, with follow-up questions or a photo',
  summary: 'Record your answers, let AI ask what to tell next, and tell the story behind an old photo.',
  route: '/memoir',
  related: ['memoir', 'simple-memoir', 'own-model', 'life-eras'],
  sections: [
    {
      heading: 'Write or record an answer',
      steps: [
        'Press **Answer** under a question, and write in **Your answer**.',
        'Or press **Record my answer**, speak, then **Stop recording**. You can also **Upload a recording** you made elsewhere.',
        'With AI, **Turn the recording into text** writes it into your answer, for you to correct.',
        'If the memory belongs to another time of your life, pick it under **Life era this memory belongs to**.',
        'Press **Save answer**.',
      ],
    },
    {
      heading: 'Let AI ask you follow-up questions',
      steps: [
        'Write part of your answer.',
        'Under **Interview mode**, press **Ask me follow-up questions**. Up to three questions about what you wrote appear under **To tell more**.',
        'Press **Answer this** beside one: it is added to the end of your answer, ready for you to write below it.',
        '**Ask me other questions** asks a new round.',
      ],
      screenshot: {
        id: 'memoir-follow-ups',
        alt: 'An answer about a stone house with a fig tree and a bakery below, and under Interview mode two follow-up questions, each with an Answer this button.',
        caption: 'Follow-up questions about what the answer says, to help you tell more.',
      },
      paragraphs: [
        'The questions stay with what you wrote: they never invent a name, a place or a feeling. Nothing is kept once the form is closed.',
      ],
    },
    {
      heading: 'Tell a photo’s story',
      steps: [
        'Under **Photo prompts**, press **Tell a photo’s story**.',
        '**Choose a photo**, and if you like **Describe the photo (optional)**.',
        'Under **What is happening here?**, tell the story, and pick its **Life chapter**.',
        'Press **Save the story**. Your book places the photo next to it.',
      ],
    },
  ],
  tips: [
    'The follow-up questions are in the language of your answer.',
  ],
  limits: [
    'A recording lasts up to 15 minutes, and an uploaded one up to 5 MB. A photo is JPEG, PNG, GIF or WebP, up to 5 MB.',
    'Interview mode and turning a recording into text need AI, and are not offered when your memoir diary’s **AI** is **Off**. With **My own model only**, a recording is turned into text on your device as soon as it is there.',
  ],
};

export default article;
