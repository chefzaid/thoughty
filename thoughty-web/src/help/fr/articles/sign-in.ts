import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'sign-in',
  category: 'privacy-and-account',
  title: 'Se connecter et se déconnecter',
  summary: 'Connectez-vous avec votre e-mail ou votre nom d’utilisateur, un code de connexion ou l’authentification unique, et déconnectez-vous sans rien laisser de vous à l’écran.',
  route: '/login',
  related: ['create-account', 'cant-sign-in', 'two-factor', 'active-sessions', 'change-password'],
  sections: [
    {
      heading: 'Se connecter',
      steps: [
        'Sur la page d’accueil, appuyez sur **Se connecter**.',
        'Saisissez votre **Email ou nom d\'utilisateur** et votre **Mot de passe**. Les majuscules et les minuscules ne comptent pas dans l’e-mail ni dans le nom d’utilisateur.',
        'Appuyez sur **Se connecter**. Le journal s’ouvre.',
      ],
    },
    {
      heading: 'Avec la double authentification',
      paragraphs: [
        'Si vous avez activé la double authentification, la page demande ensuite le code à 6 chiffres envoyé à votre e-mail. Tapez-le dans **Code de vérification** et appuyez sur **Vérifier et se connecter**. **Renvoyer le code** en envoie un nouveau. Chaque tentative de connexion dure 10 minutes : ensuite, recommencez avec votre mot de passe.',
      ],
    },
    {
      heading: 'Avec l’authentification unique ou Google',
      paragraphs: [
        'Quand votre serveur est configuré pour eux, la page de connexion propose aussi **Continuer avec SSO** et **Continuer avec Google**. Si vous avez déjà un compte avec la même adresse e-mail vérifiée, vous vous connectez à ce compte ; sinon, un nouveau compte est créé avec le nom que donne votre fournisseur.',
      ],
    },
    {
      heading: 'Se déconnecter',
      paragraphs: [
        'Appuyez sur **Déconnexion**, à côté de votre profil dans le menu. Vous êtes déconnecté aussitôt, dans tous les onglets de ce navigateur, et rien de votre journal ne reste sur la page : la personne qui se connecte ensuite sur ce navigateur ne voit que le sien.',
        'Une session que vous n’utilisez pas pendant 7 jours se termine d’elle-même, tout comme celle que vous déconnectez depuis un autre appareil ou que vous fermez en changeant de mot de passe. Thoughty vous demande alors de vous reconnecter.',
      ],
    },
  ],
  tips: [
    'Mot de passe oublié ? Appuyez sur **Mot de passe oublié ?** sur la page de connexion.',
    'Sur un ordinateur partagé, déconnectez-vous une fois fini, et utilisez **Flouter le texte des entrées** quand quelqu’un regarde.',
  ],
  limits: [
    'Après 5 tentatives de connexion en 15 minutes, la page dit « Trop de tentatives. Patientez un instant et réessayez. »',
    'Un compte qui se connecte avec l’authentification unique ou Google n’a pas de mot de passe Thoughty, sauf s’il en avait un avant.',
  ],
};

export default article;
