import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'follow-writers',
  category: 'sharing-and-social',
  title: 'Suivre des auteurs et des sujets',
  summary: 'Suivez les auteurs et les tags qui vous plaisent, voyez qui vous suit, et retirez un abonné discrètement.',
  route: '/feed',
  related: ['followers-by-approval', 'the-feed', 'mute-and-block', 'messages'],
  sections: [
    {
      heading: 'Suivre un auteur ou un sujet',
      steps: [
        'Dans le fil, appuyez sur **Suivre** à côté du nom d’un auteur. Le bouton indique alors **Abonné** ; appuyez de nouveau pour ne plus le suivre.',
        'Pour suivre un sujet, appuyez sur un tag sous une entrée, puis sur **Suivre le sujet**.',
        'Ouvrez l’onglet **Abonnements** pour lire leurs entrées.',
      ],
    },
    {
      heading: 'Votre onglet Abonnements',
      paragraphs: [
        'Au-dessus des entrées, **Personnes que vous suivez** et **Sujets que vous suivez** listent ce que vous suivez, chacun avec une croix pour arrêter. **Vos abonnés** liste qui vous suit : vous seul le voyez.',
        'La croix à côté d’un abonné le retire. Il n’en est pas averti, et peut vous suivre de nouveau.',
      ],
      screenshot: {
        id: 'feed-following',
        alt: 'Le panneau de l’onglet Abonnements : Personnes que vous suivez (maya et sam), Sujets que vous suivez (#balades), Demandent à vous suivre (ines, avec les boutons pour approuver et refuser) et Vos abonnés (maya et sam), avec les compteurs Abonnements : 2, Abonnés : 2 et Demandes : 1.',
        caption: 'Qui vous suivez, ce que vous suivez, et qui vous suit.',
      },
    },
  ],
  tips: [
    'Les auteurs que vous suivez et qui vous suivent aussi peuvent vous écrire dans **Messages**.',
  ],
  limits: [
    'Un auteur qui approuve ses abonnés reçoit une demande à la place : voyez l’article sur l’approbation des abonnés.',
    'Suivre n’est pas possible tant que votre serveur a mis le partage en pause.',
  ],
};

export default article;
