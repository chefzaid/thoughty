import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'moderation-decisions',
  category: 'moderation',
  title: 'Quand une décision vous concerne',
  summary: 'Ce que vous voyez quand un administrateur agit sur l’une de vos entrées, et ce qui n’est pas touché.',
  route: '/journal',
  related: ['appeal-a-decision', 'report-an-entry', 'entry-visibility', 'private-share-links', 'sharing-paused'],
  sections: [
    {
      heading: 'La notification',
      paragraphs: [
        'Quand un administrateur donne suite à des signalements sur votre entrée, la cloche vous dit ce qui a été décidé et pourquoi, jamais qui a signalé, avec **Contester cette décision**. Un signalement classé ne vous dit rien.',
      ],
      screenshot: {
        id: 'moderation-notice',
        alt: 'Une notification : Un administrateur vous demande de rendre « Balade au bord de la rivière » privée d’ici le 21 mai 2026 à 23:59. Si elle est encore partagée à cette date, elle sera masquée du fil. Raison : Autre chose. Dessous, Contester cette décision.',
        caption: 'Chaque décision vient avec un moyen de la contester.',
      },
    },
    {
      heading: 'Ce qu’un administrateur peut décider',
      paragraphs: [
        'Vous demander de rendre l’entrée privée avant une date. Si elle est encore partagée à cette date, elle est masquée du fil d’elle-même.',
        'Masquer l’entrée du fil, ou l’en retirer.',
        'Suspendre vos partages jusqu’à une date, ou y mettre fin définitivement.',
      ],
    },
    {
      heading: 'Tant que vos partages sont suspendus ou arrêtés',
      paragraphs: [
        'Aucune de vos entrées partagées n’atteint personne : elles quittent le fil, ses commentaires et j’aime, et les messages qui les partageaient. Vous ne pouvez ni rendre une entrée publique, ni la partager avec des personnes choisies, ni commenter l’entrée de quelqu’un, et un import fait tout entrer en privé.',
        'Quand une suspension prend fin, ou qu’un administrateur la lève, vos entrées reviennent dans le fil et la cloche vous dit que vos partages publics sont rétablis.',
      ],
    },
    {
      heading: 'Ce qui n’est pas touché',
      paragraphs: [
        'Votre journal privé, vos j’aime, vos abonnements, vos entrées enregistrées et vos messages ne sont pas touchés. Vous pouvez toujours modifier une entrée déjà partagée, ou la rendre privée, et vos liens privés continuent de fonctionner.',
      ],
    },
  ],
  limits: [
    'Les entrées masquées ou retirées par la modération le restent, même après le rétablissement de vos partages.',
  ],
};

export default article;
