import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'simple-memoir',
  category: 'books-and-memoir',
  title: 'Le mode simple, pour quelqu’un qui veut seulement répondre',
  summary: 'Une grande question et un grand bouton, pour un grand-parent ou quiconque veut simplement raconter son histoire.',
  route: '/memoir/simple',
  related: ['memoir', 'memoir-answers'],
  sections: [
    {
      heading: 'Ouvrir le mode simple',
      steps: [
        'Sur la page Mémoires, trouvez la carte **Mode simple** et appuyez sur **Ouvrir le mode simple**.',
        'Pour y arriver à chaque fois, cochez **Ouvrir en mode simple à la connexion et depuis l’e-mail de la semaine**.',
      ],
      paragraphs: [
        'Le mode simple ne montre que la question, en grands caractères, et un bouton. Pas de menu, pas de pied de page, rien d’autre à chercher.',
      ],
    },
    {
      heading: 'Répondre',
      steps: [
        'Appuyez sur **Enregistrer ma réponse à voix haute** et parlez. Appuyez sur **Arrêter l’enregistrement** quand vous avez fini.',
        'Appuyez sur **Réécouter votre réponse** pour l’entendre, **Recommencer** pour la refaire, ou **Garder ma réponse**.',
        'Un remerciement dit que la réponse est gardée et quand arrive la prochaine question.',
      ],
      screenshot: {
        id: 'simple-memoir',
        alt: 'Le mode simple : Vos mémoires, Enfance, la question sur la maison de votre enfance en très grands caractères, un grand bouton Enregistrer ma réponse à voix haute, et le lien Ouvrir l’application complète.',
        caption: 'Le mode simple : la question et un seul bouton.',
      },
    },
  ],
  tips: [
    'Si le navigateur ne peut pas enregistrer ou si le micro est refusé, un grand champ de texte prend la place du bouton.',
    'Après une réponse à une question plus ancienne, **Répondre à la question de la semaine** propose celle de la semaine.',
  ],
  limits: [
    'Une réponse enregistrée est gardée comme enregistrement, sans texte. Dans le journal, **Transcrire l\'audio** peut la transcrire.',
    'Arrêter les mémoires désactive le mode simple.',
  ],
};

export default article;
