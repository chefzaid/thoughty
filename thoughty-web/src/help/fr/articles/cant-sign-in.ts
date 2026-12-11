import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'cant-sign-in',
  category: 'troubleshooting',
  title: 'Vous n’arrivez pas à vous connecter',
  summary: 'Ce que veut dire chaque message de connexion, et que faire pour un mot de passe, un code, Google ou l’authentification unique.',
  route: '/login',
  related: ['sign-in', 'change-password', 'two-factor', 'email-not-arriving', 'contact-support'],
  sections: [
    {
      heading: '« E-mail ou mot de passe invalide. »',
      paragraphs: [
        'L’e-mail, le nom d’utilisateur ou le mot de passe ne correspond à aucun compte. Vérifiez qu’il n’y a pas de faute de frappe ni de verrouillage des majuscules, ou essayez votre nom d’utilisateur au lieu de votre e-mail. Le message est le même quand aucun compte n’a cette adresse, pour que personne ne puisse savoir qui en a un.',
      ],
      steps: [
        'Toujours refusé ? Appuyez sur **Mot de passe oublié ?** et choisissez un nouveau mot de passe depuis le lien reçu par e-mail.',
        'Vous vous êtes inscrit avec Google ou l’authentification unique ? Utilisez de nouveau **Continuer avec Google** ou **Continuer avec SSO** : un tel compte peut ne pas avoir de mot de passe.',
      ],
    },
    {
      heading: '« Trop de tentatives. Patientez un instant et réessayez. »',
      paragraphs: [
        'La connexion permet 5 essais en 15 minutes. Patientez un peu, puis réessayez.',
      ],
    },
    {
      heading: 'Le code ne marche pas',
      paragraphs: [
        '« Code de vérification invalide ou expiré. » Le code est mal tapé ou trop ancien : appuyez sur **Renvoyer le code** et utilisez l’e-mail le plus récent. « Ce code de vérification a déjà été utilisé. » Chaque code ne marche qu’une fois. « Cette tentative de connexion a expiré. Recommencez. » Une tentative de connexion dure 10 minutes : revenez en arrière et saisissez de nouveau votre mot de passe.',
      ],
    },
    {
      heading: 'Google ou l’authentification unique',
      paragraphs: [
        '« L’e-mail de votre compte Google est absent ou non vérifié. » et « Votre compte d’authentification unique est incomplet ou non vérifié. » veulent dire que votre fournisseur n’a pas confirmé votre adresse : vérifiez-la d’abord chez lui. « La connexion avec Google n’est pas disponible pour le moment. » veut dire qu’elle ne peut pas servir pour l’instant : connectez-vous plutôt avec votre e-mail et votre mot de passe. « La connexion SSO n\'a pas abouti. Réessayez, ou connectez-vous avec votre e-mail et votre mot de passe Thoughty. » veut dire que le passage par votre fournisseur a été interrompu.',
      ],
    },
    {
      heading: 'Votre session s’est terminée',
      paragraphs: [
        '« Votre session a expiré. Veuillez vous reconnecter. » ou « Votre session n’est plus valide. Veuillez vous reconnecter. » Vous avez été déconnecté : après 7 jours sans utiliser Thoughty, après un changement de mot de passe, ou depuis un autre appareil. Reconnectez-vous ; un brouillon en cours reste sur l’appareil.',
      ],
    },
  ],
  limits: [
    '« Ce compte a été supprimé. Contactez le support si vous pensez qu’il s’agit d’une erreur. » Un compte supprimé ne peut plus se connecter.',
    '« Ce lien d’inscription est invalide, a expiré ou a déjà été utilisé. » Inscrivez-vous de nouveau pour recevoir un nouveau lien.',
  ],
};

export default article;
