import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'live-updates',
  category: 'troubleshooting',
  title: 'Les nouveaux messages et notifications tardent à s’afficher',
  summary: 'Comment Thoughty affiche les nouveaux messages, notifications et commentaires au moment où ils arrivent, et ce qu’il fait quand la connexion en direct est coupée.',
  route: '/messages',
  related: ['the-bell', 'messages-notifications', 'the-feed', 'offline'],
  sections: [
    {
      heading: 'Ce qui arrive en direct',
      paragraphs: [
        'Tant que Thoughty est ouvert, une connexion en direct apporte aussitôt les nouveaux messages, les notifications de la cloche, les commentaires et mentions J’aime d’une entrée dont vous avez ouvert les commentaires, et le bandeau des nouvelles entrées du fil.',
      ],
    },
    {
      heading: 'Quand la connexion en direct est coupée',
      paragraphs: [
        'Thoughty vérifie toujours de lui-même, simplement moins souvent : une conversation ouverte toutes les 20 secondes, la cloche toutes les minutes tant que la page est au premier plan, et le fil de temps en temps. La connexion revient d’elle-même, en réessayant après une attente qui grandit jusqu’à une minute.',
      ],
      steps: [
        'Attendez une minute, ou rechargez la page.',
        'Vérifiez votre connexion. Certains réseaux d’entreprise et VPN bloquent les connexions en direct : les vérifications ci-dessus continuent d’y marcher.',
        'Si vous avez été déconnecté sur un autre appareil ou avez changé de mot de passe, reconnectez-vous.',
      ],
    },
  ],
  limits: [
    'La connexion en direct, la cloche et les messages ne sont là que tant que votre serveur permet le partage.',
    'Rien n’arrive en notification sur téléphone ni par e-mail : les notifications restent dans l’application.',
  ],
};

export default article;
