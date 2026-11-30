import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'feature-turned-off',
  category: 'troubleshooting',
  title: 'A feature says it is turned off for now',
  summary: 'Your server can pause AI, the book converter, cloud sync or sharing for everyone, and keeps everything you made with them.',
  related: ['ai-not-available', 'sharing-paused', 'cloud-sync', 'make-a-book'],
  sections: [
    {
      heading: 'What can be turned off',
      paragraphs: [
        'Whoever runs your server can switch four features off for everyone, without an update. Where you would look for one, a short note says so:',
      ],
      steps: [
        'AI: “AI features are turned off for now. Everything else works as usual, and your AI settings are kept.”',
        'The book converter: “The book converter is turned off for now. Your entries and saved book versions are kept.”',
        'Cloud sync: “Cloud sync is turned off for now. Your connections and schedules are kept, and syncing starts again when it is back.”',
        'Sharing: “Sharing is turned off for now: the feed and private links are paused. Nothing you shared was changed, and it all comes back when sharing is on again.”',
      ],
    },
    {
      heading: 'What to do',
      paragraphs: [
        'Nothing on your side: your settings, keys, saved books, cloud connections, private links and public entries are kept as they were, and come back when the feature is on again. A request that reaches the server meanwhile says “This feature is turned off for now. Try again later.”',
      ],
    },
  ],
  limits: [
    'Only whoever runs your server can turn a feature back on.',
    'A scheduled cloud sync waits, and runs once cloud sync is back.',
  ],
};

export default article;
