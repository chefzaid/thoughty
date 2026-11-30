import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'message-requests',
  category: 'messages',
  title: 'Message requests',
  summary: 'Let writers you do not follow each other with send you one first message, and answer the ones you get.',
  route: '/messages',
  related: ['messages', 'mute-and-block', 'followers-by-approval', 'delete-messages'],
  sections: [
    {
      heading: 'Accept requests',
      steps: [
        'Open **Profile** › **Public entries**.',
        'Turn on **Accept message requests from writers I don\'t follow back**. It is saved at once, and it is off until you turn it on.',
      ],
    },
    {
      heading: 'Answer a request',
      paragraphs: [
        'Requests wait in **Messages** under **Requests**, beside **Conversations**, with how many wait. They come quietly: no notification, no email, and they do not count as unread.',
        'Open one to read its message, then choose **Accept** to make it an ordinary conversation, **Decline** to delete it for you, or block its writer.',
      ],
      screenshot: {
        id: 'message-request',
        alt: 'The Requests tab, Requests (1), with a request from ines open: her message about radishes, the note that ines does not follow you back, and the Accept, Decline and Block ines buttons.',
        caption: 'A request is one message, waiting for your answer.',
      },
    },
    {
      heading: 'Send a request',
      steps: [
        'In the feed, press the ⋯ button beside the writer’s name and choose to write to them.',
        'Write one message and press **Send**.',
      ],
      paragraphs: [
        'If you follow each other, it goes as an ordinary message. If not, it goes as a request, and you can write again once they accept it.',
      ],
    },
  ],
  limits: [
    'A request reaches a writer only if they accept requests and you can see their public entries. Otherwise the dialog says you can’t write to them for now, with no reason given, so nobody can find out who accepts requests.',
    'A declined writer is not told, and cannot write to you again until you follow each other.',
    'Turning the setting off keeps the requests already waiting.',
    'You can send up to 10 requests an hour.',
  ],
};

export default article;
