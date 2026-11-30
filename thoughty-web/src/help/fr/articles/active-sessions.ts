import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'active-sessions',
  category: 'privacy-and-account',
  title: 'Voir où vous êtes connecté, et déconnecter vos autres appareils',
  summary: 'Listez les navigateurs connectés à votre compte, et fermez ceux que vous n’utilisez plus.',
  route: '/profile',
  related: ['account-activity', 'sign-in', 'change-password', 'two-factor'],
  sections: [
    {
      heading: 'Vos sessions actives',
      paragraphs: [
        'Chaque navigateur ou appareil connecté à votre compte est une session. Ouvrez **Profil** et trouvez **Sessions actives** dans la section **Confidentialité** : chacune indique quand elle a été créée et quand elle expire. Celle que vous utilisez est la **Session actuelle**.',
      ],
      screenshot: {
        id: 'active-sessions',
        alt: 'Le tableau Sessions actives : la Session actuelle et les sessions 38 et 35, chacune avec ses dates Créée et Expire et un bouton Révoquer, grisé pour la session actuelle, et le bouton Déconnecter les autres sessions en dessous.',
        caption: 'Trois sessions : ce navigateur et deux autres.',
      },
    },
    {
      heading: 'Fermer une session',
      steps: [
        'Appuyez sur **Révoquer** pour fermer une session. Ce navigateur est déconnecté et perd aussitôt ses mises à jour en direct.',
        'Ou appuyez sur **Déconnecter les autres sessions** pour fermer toutes les sessions sauf celle-ci.',
      ],
    },
  ],
  tips: [
    'Une session expire 7 jours après sa dernière utilisation ; chaque fois que vous revenez, elle repart.',
    'Changer ou réinitialiser votre mot de passe, ou supprimer votre compte, ferme aussi toutes les sessions.',
  ],
  limits: [
    'La liste ne nomme pas le navigateur de chaque session : **Activité du compte**, juste en dessous, indique de quel navigateur et de quel système vient chaque connexion.',
    'Vous ne pouvez pas révoquer la session que vous utilisez : appuyez plutôt sur **Déconnexion**.',
  ],
};

export default article;
