import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'change-password',
  category: 'privacy-and-account',
  title: 'Changer ou réinitialiser votre mot de passe',
  summary: 'Changez votre mot de passe dans votre profil, ou choisissez-en un nouveau depuis un lien reçu par e-mail si vous l’avez oublié.',
  route: '/profile',
  related: ['sign-in', 'active-sessions', 'two-factor', 'cant-sign-in'],
  sections: [
    {
      heading: 'Le changer',
      steps: [
        'Ouvrez **Profil** et trouvez la section **Confidentialité**.',
        'Saisissez votre **Mot de passe actuel**, puis le **Nouveau mot de passe** et le même dans **Confirmer le nouveau mot de passe**.',
        'Appuyez sur **Changer le mot de passe**.',
      ],
      paragraphs: [
        'Un nouveau mot de passe compte au moins 8 caractères, avec une majuscule, une minuscule, un chiffre et un symbole ; la règle est écrite sous le champ.',
        'Le changer ferme toutes les sessions de votre compte : vos autres appareils sont déconnectés aussitôt, et celui-ci vous demande de vous reconnecter avec le nouveau mot de passe dans les 15 minutes.',
      ],
    },
    {
      heading: 'Réinitialiser un mot de passe oublié',
      steps: [
        'Sur la page de connexion, appuyez sur **Mot de passe oublié ?**.',
        'Saisissez votre e-mail et appuyez sur **Envoyer le lien de réinitialisation**. La page dit la même chose pour toutes les adresses, pour que personne n’apprenne lesquelles ont un compte.',
        'Ouvrez le lien de l’e-mail. Il fonctionne une fois, pendant une heure, et seul le lien le plus récent marche.',
        'Sur **Choisissez un nouveau mot de passe**, tapez-le deux fois et appuyez sur **Enregistrer le nouveau mot de passe**. Tous les appareils sont déconnectés, celui-ci compris ; connectez-vous avec le nouveau mot de passe (et votre code, si la double authentification est activée).',
      ],
    },
  ],
  tips: [
    'Quelque chose que vous ne reconnaissez pas dans l’activité du compte ? Changez votre mot de passe, puis **Déconnecter les autres sessions**.',
  ],
  limits: [
    'Un compte qui se connecte avec l’authentification unique ou Google n’a pas de mot de passe à changer : « Ce compte n’a pas de mot de passe à modifier, car il se connecte avec un autre fournisseur. »',
    'Un lien utilisé ou expiré dit « Ce lien de réinitialisation est invalide, a expiré ou a déjà été utilisé. » et demande votre e-mail pour en envoyer un nouveau.',
    'Un lien de réinitialisation peut être demandé 3 fois par heure.',
  ],
};

export default article;
