import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'contact-support',
  category: 'troubleshooting',
  title: 'Contacter le support',
  summary: 'Écrivez à l’équipe Thoughty avec le formulaire de contact, et sachez où vont les idées et les contestations.',
  route: '/contact',
  related: ['error-messages', 'appeal-a-decision', 'cant-sign-in', 'delete-account'],
  sections: [
    {
      heading: 'Envoyer un message',
      steps: [
        'Ouvrez la page Contact : **Nous contacter** en bas de chaque page publique, ou **Écrivez-nous** à la fin d’un article d’aide.',
        'Sous **Envoyer un message**, indiquez votre **Nom** et l’**E-mail** où vous répondre (le vôtre est déjà rempli si vous êtes connecté).',
        'Dans **Message**, dites ce que vous faisiez, ce que vous attendiez et ce qui s’est passé, avec les mots exacts de tout message affiché.',
        'Appuyez sur **Envoyer le message**. La page dit « Merci, votre message a été envoyé. Nous vous répondrons par e-mail. »',
      ],
    },
    {
      heading: 'Idées et contestations',
      paragraphs: [
        'Une idée de fonctionnalité ? Appuyez sur **Ouvrir le tableau de la communauté**, sous le formulaire, pour la partager là où chacun peut voter. Pour demander qu’une décision de modération soit réexaminée, utilisez **Contester cette décision** dans la cloche.',
      ],
    },
  ],
  tips: [
    'La page Contact liste aussi des lignes d’écoute, si vous traversez un moment difficile.',
  ],
  limits: [
    'Un message compte de 10 à 5 000 caractères. N’y mettez ni mot de passe ni rien que vous n’écririez pas dans un e-mail.',
    'Une même adresse peut envoyer 5 messages par heure. Si la page dit « Les messages ne peuvent pas être envoyés depuis cette page pour le moment. Partagez plutôt vos idées sur le tableau de la communauté. », votre serveur ne peut pas les envoyer ; « Votre message n’a pas pu être envoyé. Réessayez dans quelques minutes. » veut dire que le serveur de messagerie l’a refusé pour l’instant. Ce que vous avez écrit reste dans le formulaire.',
  ],
};

export default article;
