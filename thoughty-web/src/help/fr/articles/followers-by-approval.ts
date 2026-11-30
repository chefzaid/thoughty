import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'followers-by-approval',
  category: 'sharing-and-social',
  title: 'Approuver vos abonnés',
  summary: 'Faites demander d’abord les nouveaux abonnés, pour que seules les personnes que vous approuvez lisent vos entrées publiques.',
  route: '/profile',
  related: ['follow-writers', 'share-with-selected-people', 'message-requests', 'mute-and-block'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** › **Entrées publiques**.',
        'Activez **Abonnés sur approbation**. C’est enregistré aussitôt.',
      ],
      paragraphs: [
        'Vos abonnés actuels restent approuvés. Désormais, **Suivre** sur vos entrées devient **Demander à suivre** pour tous les autres.',
      ],
    },
    {
      heading: 'Répondre à une demande',
      paragraphs: [
        'La cloche vous prévient quand quelqu’un demande. Dans l’onglet **Abonnements** du fil, **Demandent à vous suivre** les liste, chacun avec une coche pour approuver et une croix pour refuser. Un auteur refusé n’en est pas averti.',
      ],
    },
    {
      heading: 'Ce que voient les autres avant votre approbation',
      paragraphs: [
        'Un auteur que vous n’avez pas approuvé voit vos entrées publiques sous forme de carte réduite : votre nom, le jour et le titre, avec **Demander à suivre** à la place du texte. Les sujets et les recherches ne listent jamais une telle entrée.',
      ],
      screenshot: {
        id: 'feed-teaser',
        alt: 'Une entrée de lena montrée en aperçu : son nom, le 12 mai 2026, le titre Les lettres de ma grand-mère, la note disant que seuls les abonnés approuvés par lena peuvent la lire, et le bouton Demander à suivre.',
        caption: 'Une entrée d’un auteur qui approuve ses abonnés, avant qu’il vous approuve.',
      },
    },
    {
      heading: 'Quand vous demandez à suivre quelqu’un',
      paragraphs: [
        'Appuyez sur **Demander à suivre**. Le bouton indique alors **Demande envoyée** ; appuyez de nouveau, ou sur la croix à côté de l’auteur sous **En attente d’approbation**, pour retirer la demande.',
      ],
    },
  ],
  limits: [
    'Désactiver l’option demande d’abord confirmation, puis approuve chaque demande encore en attente (**Désactiver et approuver**).',
    'Bloquer un auteur met aussi fin à sa demande.',
  ],
};

export default article;
