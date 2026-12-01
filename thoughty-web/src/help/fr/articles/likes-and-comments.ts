import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'likes-and-comments',
  category: 'sharing-and-social',
  title: 'Aimer et commenter',
  summary: 'Aimez des entrées et des commentaires dans le fil, prenez part à la conversation sous une entrée, et supprimez un commentaire.',
  route: '/feed',
  related: ['comment-controls', 'the-feed', 'messages-notifications', 'report-an-entry'],
  sections: [
    {
      heading: 'Aimer une entrée ou un commentaire',
      paragraphs: [
        'Appuyez sur le cœur sous une entrée, ou sous un commentaire, pour l’aimer ; appuyez de nouveau pour retirer votre j’aime. Le nombre à côté compte les j’aime.',
      ],
    },
    {
      heading: 'Commenter',
      steps: [
        'Appuyez sur le bouton des commentaires sous l’entrée. Il indique combien il y en a.',
        'Écrivez dans **Écrire un commentaire**, jusqu’à 1 000 caractères.',
        'Appuyez sur **Publier**.',
      ],
      screenshot: {
        id: 'feed-comments',
        alt: 'Une entrée de maya, Matin de marché, avec 5 j’aime, les boutons Enregistrer et Écrire à ce sujet, ses commentaires ouverts : un de sam, Garde-m’en quelques-unes la prochaine fois !, et le champ Écrire un commentaire avec le bouton Publier.',
        caption: 'Une entrée avec ses commentaires ouverts.',
      },
    },
    {
      heading: 'Supprimer un commentaire',
      paragraphs: [
        'Le bouton de la corbeille supprime votre propre commentaire, ou tout commentaire sur vos propres entrées, après confirmation. Il est supprimé pour tout le monde.',
      ],
    },
  ],
  tips: [
    'L’auteur de l’entrée est prévenu de votre commentaire et de votre j’aime par sa cloche, et vous l’êtes des leurs sur vos entrées.',
    'Tant que les commentaires de votre entrée, ou d’une entrée que vous avez commentée, sont ouverts, les nouveaux commentaires et j’aime s’affichent en une seconde, sans les rouvrir.',
    'Quand un auteur a partagé la discussion IA d’une entrée, **Discussion IA partagée** sous l’entrée ouvre cette discussion : aimez-la et commentez-la de la même façon. Son auteur en est prévenu par sa cloche, et peut supprimer n’importe quel commentaire dessus.',
  ],
  limits: [
    'Vous ne pouvez pas aimer vos propres entrées ni vos propres commentaires.',
    'L’auteur peut fermer les commentaires, les réserver à ses abonnés, ou masquer un commentaire.',
  ],
};

export default article;
