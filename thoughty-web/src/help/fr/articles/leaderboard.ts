import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'leaderboard',
  category: 'sharing-and-social',
  title: 'Le classement et vos succès',
  summary: 'Voyez les auteurs les plus actifs et les entrées les plus aimées et commentées, ainsi que votre karma et vos badges.',
  route: '/feed',
  related: ['the-feed', 'likes-and-comments', 'stats-overview'],
  sections: [
    {
      heading: 'Le classement',
      steps: [
        'Dans **Social** › **Fil public**, appuyez sur **Classement**.',
        'Choisissez **Cette semaine**, **Ce mois-ci**, **Cette année** ou **Depuis toujours**.',
      ],
      paragraphs: [
        'Il liste les **Auteurs les plus actifs**, les **Entrées les plus aimées** et les **Entrées les plus commentées**.',
      ],
      screenshot: {
        id: 'leaderboard',
        alt: 'La page Classement pour Ce mois-ci : Auteurs les plus actifs, maya en tête avec 2 entrées publiques, puis sam, robin et lena avec 1 chacun.',
        caption: 'Seules les entrées publiques comptent.',
      },
    },
    {
      heading: 'Vos succès',
      paragraphs: [
        '**Profil** › **Succès** montre votre **Karma**, les j’aime et commentaires que d’autres ont laissés sur vos entrées et commentaires publics plus vos abonnés, et dix badges, comme les séries d’écriture et les j’aime reçus. Vous seul voyez cette section.',
      ],
    },
  ],
  limits: [
    'Seules les entrées publiques visibles dans le fil comptent. Les entrées partagées avec des personnes choisies, et les j’aime et commentaires des auteurs sur leurs propres entrées, jamais.',
    'Le mode calme masque **Succès**.',
  ],
};

export default article;
