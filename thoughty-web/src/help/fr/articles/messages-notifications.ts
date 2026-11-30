import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'messages-notifications',
  category: 'messages',
  title: 'Les messages non lus et la cloche',
  summary: 'Où Thoughty vous prévient des nouveaux messages, commentaires, j’aime et abonnés.',
  route: '/messages',
  related: ['messages', 'group-conversations', 'likes-and-comments', 'quiet-mode', 'the-bell'],
  sections: [
    {
      heading: 'Les messages non lus',
      paragraphs: [
        'Le menu compte vos messages non lus à côté de **Messages**, avec un point sur le groupe **Social** fermé. Dans **Conversations**, chaque conversation indique combien sont nouveaux.',
      ],
    },
    {
      heading: 'La cloche',
      paragraphs: [
        'La cloche, à côté de la capture rapide, montre combien de notifications sont arrivées depuis sa dernière ouverture. L’ouvrir liste les 30 plus récentes : commentaires et j’aime sur vos entrées publiques, j’aime sur vos commentaires, nouveaux abonnés, demandes pour vous suivre, et une ligne par conversation avec des messages non lus, qui cite le plus récent.',
        'Appuyez sur une notification pour ouvrir son entrée dans le fil ou sa conversation. Lire une conversation fait disparaître sa notification.',
      ],
      screenshot: {
        id: 'messages-bell',
        alt: 'La liste Notifications : maya vous a envoyé un message, cité, marqué Nouveau ; sam a aimé « Balade au bord de la rivière », marqué Nouveau ; et sam a commenté « Balade au bord de la rivière », avec son commentaire.',
        caption: 'Une conversation fait une seule notification, quel que soit le nombre de messages.',
      },
    },
    {
      heading: 'Mises à jour en direct',
      paragraphs: [
        'Tant que Thoughty est ouvert, les compteurs et la cloche changent dès que quelque chose arrive. Sans la connexion en direct, ils sont relus chaque minute tant que la page est au premier plan.',
      ],
    },
  ],
  tips: [
    'En mode calme, la cloche et le menu montrent un point sans le nombre.',
  ],
  limits: [
    'Les notifications n’existent que dans l’application : aucun e-mail ni notification push n’est envoyé.',
    'Rien d’un auteur que vous avez masqué ou bloqué, ou qui vous a bloqué, n’arrive dans la cloche. Les messages d’un auteur masqué comptent tout de même à côté de **Messages**.',
    'La cloche et les Messages ne sont pas là tant que votre serveur a mis le partage en pause.',
  ],
};

export default article;
