import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'messages',
  category: 'messages',
  title: 'Écrire à un autre auteur',
  summary: 'Envoyez des messages privés aux auteurs que vous suivez et qui vous suivent aussi, en tête-à-tête.',
  route: '/messages',
  related: ['group-conversations', 'message-requests', 'share-in-a-message', 'delete-messages', 'messages-notifications'],
  sections: [
    {
      heading: 'Commencer une conversation',
      steps: [
        'Ouvrez **Social** › **Messages**.',
        'Sous **Écrire à**, choisissez un auteur. Cela ouvre votre conversation avec lui, toujours la même.',
        'Écrivez votre message et appuyez sur **Envoyer**, ou sur `Entrée`. `Maj+Entrée` passe à la ligne.',
      ],
      screenshot: {
        id: 'messages-conversation',
        alt: 'La page Messages : Écrire à avec maya et sam et le bouton Nouveau groupe, la liste Conversations avec Marcheurs du dimanche et maya, et la conversation avec maya, dont le premier message partage l’entrée Balade au bord de la rivière avec un lien Ouvrir dans le fil, au-dessus du champ Écrire un message et de son bouton Envoyer.',
        caption: 'Vos messages sont à droite, les siens à gauche.',
      },
    },
    {
      heading: 'Vos conversations',
      paragraphs: [
        '**Conversations** liste celles qui ont au moins un message, la plus récente d’abord, avec le dernier message et combien des siens vous n’avez pas lus.',
        'Une conversation montre ses 50 messages les plus récents ; **Afficher les messages précédents** charge les autres. L’ouvrir la marque comme lue.',
        'Tant que Thoughty est ouvert, un nouveau message s’affiche aussitôt dans la conversation. Sans la connexion en direct, la conversation est relue toutes les 20 secondes tant que la page est au premier plan.',
      ],
    },
    {
      heading: 'Quand vous ne vous suivez plus',
      paragraphs: [
        'Dès que l’un de vous cesse de suivre l’autre, la conversation peut encore être lue, mais plus recevoir de réponse. Un blocage la masque à vous deux tant qu’il dure.',
      ],
    },
  ],
  tips: [
    'Le flou de confidentialité floute aussi vos messages.',
    'Un auteur avec qui vous ne vous suivez pas l’un l’autre peut tout de même vous écrire une fois, si vous acceptez les demandes de message.',
  ],
  limits: [
    'Un message est du texte simple, jusqu’à 2 000 caractères. Un message qui n’a pas pu partir reste dans le champ avec la raison.',
    'Les messages ne sont pas là tant que votre serveur a mis le partage en pause.',
    'Les messages n’existent que dans l’application : aucun e-mail ni notification push n’est envoyé.',
  ],
};

export default article;
