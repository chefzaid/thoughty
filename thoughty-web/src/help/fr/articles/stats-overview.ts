import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'stats-overview',
  category: 'stats-and-moods',
  title: 'Vos statistiques en un coup d’œil',
  summary: 'Combien et quand vous écrivez, votre activité jour après jour, vos tags et les liens entre eux.',
  route: '/stats',
  related: ['writing-goals', 'moods', 'records-and-habits', 'diaries', 'shared-diaries', 'ai-readings'],
  sections: [
    {
      heading: 'Ouvrir vos statistiques',
      steps: [
        'Ouvrez **Analyses** › **Statistiques**.',
        'Choisissez un journal dans les onglets du haut, ou **Tous les journaux**. Toute la page suit votre choix.',
      ],
      paragraphs: [
        'Les chiffres du haut comptent vos entrées, vos tags, vos années d’écriture et vos mots. En dessous viennent votre objectif d’écriture et **Activité du journal par jour** : une année de petits carrés, un par jour, plus foncés les jours où vous avez écrit davantage.',
      ],
      screenshot: {
        id: 'stats-overview',
        alt: 'Le haut de la page Statistiques : le total des entrées, les tags uniques, les années actives et les moyennes, l’objectif de 3 entrées par semaine, et une année de carrés d’activité avec une coche sous chaque semaine où l’objectif est atteint.',
        caption: 'Le résumé, l’objectif et une année d’écriture, jour après jour.',
      },
    },
    {
      heading: 'Lire la carte d’activité',
      steps: [
        'Pointez un jour, ou allez-y avec les flèches, pour voir sa date, ses entrées et ses mots.',
        'Cliquez sur un jour, ou appuyez sur `Entrée`, pour l’ouvrir dans votre journal.',
      ],
      paragraphs: [
        'Sur un écran tactile, un premier toucher montre le jour et un second l’ouvre.',
      ],
    },
    {
      heading: 'Plus bas',
      steps: [
        '**Entrées par an** et **Entrées par mois**. **Afficher en tableau** change n’importe quel graphique en tableau.',
        '**Quand vous écrivez**, puis **Tags populaires** et **Top tags par année**.',
        '**Humeurs notées** et **Tags et humeurs**, d’après les humeurs que vous choisissez.',
        '**Records personnels**, les **Connexions** entre vos entrées et vos tags, et **Les mots que vous employez le plus**.',
        'Enfin, les lectures par l’IA : **Ton et humeur**, **Sujets abordés** et **Tendances d\'écriture**.',
      ],
    },
  ],
  tips: [
    'Choisissez un journal partagé avec vous pour le compter en entier : les entrées de tous ses membres que vous pouvez lire, et combien chacun en a écrit. Votre série, vos objectifs et vos records personnels restent les vôtres.',
    'Les semaines commencent votre premier jour de la semaine et les jours suivent votre propre horloge, tous deux réglés dans **Profil** › **Heure et calendrier**.',
  ],
  limits: [
    'Les entrées de la corbeille ne sont jamais comptées.',
    'Les lectures par l’IA n’apparaissent que si l’IA est activée. Tout le reste se passe d’IA.',
    'Avec le mode calme, les nombres sont masqués.',
  ],
};

export default article;
