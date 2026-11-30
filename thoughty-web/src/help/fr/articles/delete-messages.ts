import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'delete-messages',
  category: 'messages',
  title: 'Supprimer des messages pour vous',
  summary: 'Retirez un message ou toute une conversation de vos Messages. Les autres auteurs gardent les leurs.',
  route: '/messages',
  related: ['messages', 'group-conversations', 'message-requests'],
  sections: [
    {
      heading: 'Supprimer un message',
      steps: [
        'Appuyez sur le bouton de la corbeille à côté de l’heure du message, **Supprimer ce message pour vous**.',
        'Confirmez. Il disparaît de votre conversation seulement.',
      ],
    },
    {
      heading: 'Supprimer une conversation',
      steps: [
        'Appuyez sur **Supprimer la conversation** en haut de la conversation.',
        'Confirmez. Tous ses messages jusqu’ici disparaissent de vos Messages.',
      ],
      paragraphs: [
        'Si l’autre auteur vous écrit de nouveau, la conversation revient avec les nouveaux messages seulement. Dans un groupe, quittez le groupe pour ne plus recevoir ses messages.',
      ],
    },
  ],
  limits: [
    'La suppression ne vaut que pour vous : les autres auteurs gardent chaque message, et rien ne les en avertit.',
    'Il n’est pas possible de supprimer un message chez l’autre auteur, et une suppression est définitive.',
    'Ce que vous supprimez quitte aussi les compteurs de non-lus, la cloche et le téléchargement de vos données.',
  ],
};

export default article;
