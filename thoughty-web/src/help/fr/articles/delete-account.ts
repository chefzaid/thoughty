import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'delete-account',
  category: 'privacy-and-account',
  title: 'Supprimer votre compte',
  summary: 'Ce que fait la suppression de votre compte, comment la faire, et ce qui se passe pendant les 30 jours qui suivent.',
  route: '/profile',
  related: ['download-your-data', 'export-entries', 'what-is-encrypted', 'contact-support', 'shared-diaries'],
  sections: [
    {
      heading: 'Avant de commencer',
      paragraphs: [
        'La suppression de votre compte ne peut pas être annulée depuis l’application. Gardez d’abord ce que vous voulez : **Télécharger mes données**, dans la même section, donne un fichier avec tout, et un export garde vos entrées sous une forme à lire ou à importer ailleurs.',
      ],
    },
    {
      heading: 'Le supprimer',
      steps: [
        'Ouvrez **Profil** et descendez jusqu’à la fin de la section **Confidentialité**.',
        'Appuyez sur **Supprimer le compte** et lisez l’avertissement.',
        'Tapez `DELETE` dans le premier champ et, si vous vous connectez avec un mot de passe, votre mot de passe dans le second.',
        'Appuyez sur **Confirmer la suppression**.',
      ],
      screenshot: {
        id: 'delete-account',
        alt: 'La partie Supprimer le compte du profil : l’avertissement que l’action est irréversible et que tout sera supprimé définitivement sous 30 jours, les champs Tapez DELETE pour confirmer et Entrez votre mot de passe, et les boutons Annuler et Confirmer la suppression.',
        caption: 'Rien ne se passe tant que vous n’avez pas tapé DELETE et confirmé.',
      },
    },
    {
      heading: 'Ce qui se passe ensuite',
      policyLinks: [{ label: 'Combien de temps Thoughty garde chaque type de données', section: 'privacy-retention' }],
      paragraphs: [
        'Vous êtes déconnecté aussitôt, sur tous vos appareils, et vous ne pouvez plus vous connecter. Vos jetons d’accès cessent de fonctionner, vous quittez vos conversations de groupe, et un e-mail confirme la suppression.',
        'Sous 30 jours, votre compte et tout ce qu’il contient sont effacés pour de bon : entrées, fichiers, journaux et réglages, ainsi que vos commentaires, vos mentions J’aime et vos abonnements.',
      ],
    },
  ],
  limits: [
    'La connexion à un compte supprimé échoue. Avec Google ou l’authentification unique, elle dit « Ce compte a été supprimé. Contactez le support si vous pensez qu’il s’agit d’une erreur. »',
    'Si vous n’avez rien demandé, écrivez sans attendre depuis la page Contact, comme le dit l’e-mail.',
    'Supprimer votre compte vous retire aussitôt de chaque journal partagé. Les coauteurs de vos journaux retrouvent leurs entrées dans leur propre journal par défaut, et ce que vous avez écrit dans les journaux des autres est supprimé avec votre compte.',
  ],
};

export default article;
