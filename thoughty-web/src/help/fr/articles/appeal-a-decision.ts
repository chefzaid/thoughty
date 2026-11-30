import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'appeal-a-decision',
  category: 'moderation',
  title: 'Contester une décision',
  summary: 'Demandez qu’une décision de modération soit réexaminée, par le formulaire de contact.',
  route: '/contact?topic=appeal',
  related: ['moderation-decisions', 'report-an-entry', 'contact-support'],
  sections: [
    {
      heading: 'Envoyer une contestation',
      steps: [
        'Ouvrez la cloche et appuyez sur **Contester cette décision** sous la décision.',
        'La page de contact s’ouvre, marquée comme une contestation. Remplissez votre **Nom** et votre **E-mail**.',
        'Dans **Message**, dites de quelle entrée ou de quelle décision il s’agit et pourquoi vous n’êtes pas d’accord.',
        'Appuyez sur **Envoyer le message**.',
      ],
      screenshot: {
        id: 'contact-appeal',
        alt: 'Le formulaire Envoyer un message avec la note Vous contestez une décision de modération, les champs Nom, E-mail et Message, et le bouton Envoyer le message.',
        caption: 'Une personne lit chaque contestation.',
      },
    },
    {
      heading: 'Ce qui se passe ensuite',
      paragraphs: [
        'Votre contestation part par e-mail à l’équipe Thoughty, marquée comme telle, et une personne vous répond par e-mail. Si elle est retenue, un administrateur peut lever une suspension ou une exclusion, et la cloche vous prévient quand vos partages sont rétablis.',
      ],
    },
  ],
  limits: [
    'Le message compte de 10 à 5 000 caractères. N’y mettez ni mot de passe ni rien que vous n’écririez pas dans un e-mail.',
  ],
};

export default article;
