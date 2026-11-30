import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'error-messages',
  category: 'troubleshooting',
  title: 'What an error message means',
  summary: 'The messages Thoughty shows when something goes wrong, what each one means and what to do.',
  related: ['offline', 'cant-sign-in', 'feature-turned-off', 'contact-support'],
  sections: [
    {
      heading: 'Try again later',
      paragraphs: [
        '“Something went wrong on the server. Try again later.”, “This service is unavailable right now. Try again later.” and “An outside service did not answer. Try again later.” The problem is on the server’s side or with a service it uses, such as email, AI or cloud storage. Nothing you did caused it: wait a moment, then try again.',
        '“Too many attempts. Wait a moment and try again.” Thoughty limits how often some actions can be done, such as signing in or sending email. Wait a few minutes.',
      ],
    },
    {
      heading: 'Reload and try again',
      paragraphs: [
        '“This conflicts with a change made elsewhere. Reload and try again.” Something changed in another tab or on another device: reload the page to see it.',
        '“This draft was changed on another device.” The composer asks whether to **Use that version** or **Keep this version**.',
        '“Your settings could not be read yet, so this change was not saved. Reload the page and try again.” The page opened before your settings could be read: reload it before changing them.',
      ],
    },
    {
      heading: 'Sign in or unlock',
      paragraphs: [
        '“Please sign in again.” Your session ended: sign in again. “This is locked. Unblur it with your PIN to see it.” The entry or its diary is locked with your PIN. “Set a PIN in your profile first.” Locking needs a PIN.',
      ],
    },
    {
      heading: 'Check what you sent',
      paragraphs: [
        '“Some of the details sent are missing or invalid.” A field is empty or not in the form expected: check what you typed. “This is too large to send.” and “This file is larger than the upload limit.” A file can be up to 5 MB, a video up to 50 MB. “This type of file cannot be attached.” Pictures, PDFs, text, audio and video can be attached.',
        '“This could not be found.” It was deleted, maybe on another device, or the link is wrong. “You are not allowed to do this.” It belongs to someone else, or needs rights you do not have.',
      ],
    },
  ],
  tips: [
    'Search the help center for the words of a message: the article about that feature quotes its own messages.',
  ],
  limits: [
    'Still stuck? Write to us from the Contact page, with the message and what you were doing.',
  ],
};

export default article;
