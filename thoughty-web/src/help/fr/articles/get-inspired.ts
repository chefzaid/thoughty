import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'get-inspired',
  category: 'ai',
  title: 'Recevoir une question pour écrire',
  summary: 'Face à la page blanche, demandez à l’IA une question de réflexion tirée des tags que vous utilisez.',
  route: '/journal',
  related: ['first-entry', 'composer', 'ai-overview', 'auto-tag'],
  sections: [
    {
      heading: 'Demander une question',
      steps: [
        'Dans l’éditeur, appuyez sur **S\'inspirer**.',
        'Une question apparaît sous **Une question pour vous**.',
        'Appuyez sur **Écrire à ce sujet** pour l’ajouter à votre entrée, ou sur les flèches à côté du titre pour **Poser une autre question**.',
      ],
      screenshot: {
        id: 'get-inspired-question',
        alt: 'L’éditeur avec les boutons Reformuler, Tirer une carte, S’inspirer et Auto Tag, et un panneau Une question pour vous demandant quelle petite chose a rendu la matinée si paisible, avec un bouton Écrire à ce sujet.',
        caption: 'Une question de S’inspirer, au-dessus de l’éditeur.',
      },
    },
    {
      heading: 'Ce qu’elle lit',
      paragraphs: [
        'La question est construite à partir des noms de vos tags et de leur fréquence dans vos 200 entrées les plus récentes. Aucun texte d’entrée n’est envoyé.',
      ],
    },
  ],
  tips: [
    '**Tirer une carte**, juste à côté, donne une question d’écriture tirée d’un jeu de cartes, sans IA.',
  ],
  limits: [
    'Il faut quelques entrées taguées pour qu’elle ait de quoi partir.',
    '**S\'inspirer** n’est pas proposé dans un journal dont l’**IA** est **Désactivée** ou sur **Demander à chaque fois**. Dans un journal sur **Mon propre modèle uniquement**, votre propre modèle écrit la question à partir des tags de ce journal.',
  ],
};

export default article;
