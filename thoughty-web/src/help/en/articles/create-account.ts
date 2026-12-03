import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'create-account',
  category: 'getting-started',
  title: 'Create your account',
  summary: 'Sign up with your email, confirm it from the link we send, and choose how to start.',
  route: '/register',
  related: ['the-menu', 'first-entry', 'diaries', 'sign-in', 'verify-email'],
  sections: [
    {
      heading: 'Sign up',
      steps: [
        'On the home page, press **Sign Up**.',
        'Choose a **Username**, then enter your **Email** and a **Password**.',
        'Type the password again in **Confirm Password**, then press **Sign Up**.',
      ],
      paragraphs: [
        'Your password needs at least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol. The form shows this rule under the field and tells you before sending if the password does not follow it.',
      ],
      screenshot: {
        id: 'sign-up-form',
        alt: 'The sign-up form with the Username, Email, Password and Confirm Password fields, the password rule under the password, and the Sign Up button.',
        caption: 'The sign-up form. The rule for the password is written under the field.',
      },
    },
    {
      heading: 'Confirm your email',
      paragraphs: [
        'After you sign up, the page says **Check your email**. The email holds a link that works once, for 24 hours.',
        'Open the link. The page **Finish creating your account** asks for the password you just chose. Enter it and press **Create my account**: your account is created and your email address is already confirmed.',
        'No email? Check your spam folder, then use **Send the email again** (once a minute). If you typed the wrong address, **Use another email** takes you back to the form.',
      ],
    },
    {
      heading: 'Choose how to start',
      paragraphs: [
        'The first time you sign in, **Welcome to Thoughty** asks what brings you here:',
      ],
      steps: [
        '**A daily journal**: pick a first template, or **A blank page**, then press **Start writing**. The template becomes your default diary’s template, so each new entry starts from it.',
        '**My life story**: opens the guided memoir.',
        '**Coming from another app**: opens the importers for Day One, Journey, daily notes from Obsidian or Logseq, and Google Keep.',
        '**Skip and open my journal**: opens the journal as it is.',
      ],
      screenshot: {
        id: 'welcome-page',
        alt: 'The Welcome to Thoughty page with three choices: A daily journal, My life story and Coming from another app, and a link to skip.',
        caption: 'The welcome page appears once, the first time you sign in.',
      },
    },
  ],
  tips: [
    'The sign-up pages follow your browser’s language and theme. The **EN** / **FR** / **ES** switch at the top changes the language, and your new account keeps it.',
    'You can change the template later in **Manage Diaries**.',
  ],
  limits: [
    'For privacy, the page says the same thing for every address. If the address already has an account, the email tells its owner how to sign in or reset the password instead.',
    'Some servers also offer **Continue with SSO** or a Google button. They only appear where the server is set up for them.',
  ],
};

export default article;
