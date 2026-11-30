import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'account-activity',
  category: 'privacy-and-account',
  title: 'Consulter l’activité de votre compte',
  summary: 'Voyez les connexions et les changements de sécurité de l’année passée, et recevez un e-mail quand un nouveau navigateur se connecte.',
  route: '/profile',
  related: ['active-sessions', 'change-password', 'two-factor', 'download-your-data'],
  sections: [
    {
      heading: 'Ce qu’elle liste',
      paragraphs: [
        'Dans **Profil**, **Activité du compte** vient sous les sessions actives. Du plus récent au plus ancien et 50 à la fois (**Afficher l’activité plus ancienne** pour la suite), elle liste les connexions de l’année passée, les connexions refusées (un mot de passe ou un code faux), les déconnexions, les autres sessions déconnectées, les changements et réinitialisations de mot de passe, les changements de double authentification et de code de verrouillage, les téléchargements de données, les exports du journal, les liens de partage privés créés ou révoqués, et les jetons d’accès créés ou révoqués.',
        'Chaque ligne indique quand c’est arrivé et depuis quel navigateur et quel système, comme « Firefox sous Windows ». Aucune adresse IP n’est conservée.',
      ],
    },
    {
      heading: 'Être prévenu d’un nouveau navigateur',
      paragraphs: [
        '**M’avertir par e-mail d’une connexion depuis un nouveau navigateur** est activé tant que vous ne le désactivez pas. Quand votre compte est ouvert depuis un navigateur et un système qu’il n’a pas utilisés au cours de l’année passée, un e-mail indique lesquels et quand, avec un lien vers votre profil. Il ne contient jamais rien de ce que vous avez écrit.',
      ],
    },
  ],
  tips: [
    'Quelque chose que vous ne reconnaissez pas ? Changez votre mot de passe et appuyez sur **Déconnecter les autres sessions**.',
  ],
  limits: [
    'L’activité de plus d’un an est supprimée.',
    'L’e-mail de nouveau navigateur part à l’adresse de votre compte ; il n’est pas envoyé pour votre toute première connexion.',
  ],
};

export default article;
