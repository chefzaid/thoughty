import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'verify-email',
  category: 'privacy-and-account',
  title: 'Vérifier ou ajouter votre adresse e-mail',
  summary: 'Confirmez votre adresse pour que Thoughty puisse vous envoyer codes de connexion, liens de réinitialisation et e-mails choisis, ou ajoutez-en une à un compte qui n’en a pas.',
  route: '/profile',
  related: ['create-account', 'email-not-arriving', 'two-factor', 'email-choices'],
  sections: [
    {
      heading: 'Votre adresse est-elle vérifiée ?',
      paragraphs: [
        'En haut de **Profil**, un badge **Vérifié** à côté de votre nom indique que votre adresse est confirmée. Un compte créé depuis l’e-mail d’inscription, avec Google ou avec l’authentification unique est vérifié dès le départ.',
        'Une adresse vérifiée est nécessaire pour les codes de double authentification, pour les e-mails que vous choisissez dans **Profil** et pour la question hebdomadaire des mémoires.',
      ],
    },
    {
      heading: 'La vérifier',
      steps: [
        'Dans **Profil**, appuyez sur **Renvoyer l\'email de vérification** à côté de votre nom.',
        'Ouvrez le lien de l’e-mail. Il fonctionne une fois, pendant 24 heures.',
        'La page indique « Votre email est vérifié. » Appuyez sur **Continuer vers Thoughty**.',
      ],
    },
    {
      heading: 'Ajouter une adresse à un compte qui n’en a pas',
      paragraphs: [
        'Certains comptes anciens n’ont pas d’adresse e-mail. Ils s’ouvrent sur **Ajoutez votre adresse e-mail** à la connexion, au lieu du journal.',
      ],
      steps: [
        'Saisissez une adresse que vous pouvez lire et appuyez sur **Envoyer le lien de confirmation**.',
        'Ouvrez le lien de l’e-mail (il fonctionne une fois, pendant 24 heures). L’adresse est enregistrée, déjà vérifiée, et le journal s’ouvre.',
        'De retour sur la page, **J’ai ouvert le lien** vérifie à nouveau, **Renvoyer le lien** en envoie un nouveau et **Utiliser une autre adresse** permet de changer d’adresse.',
      ],
    },
  ],
  tips: [
    'Les e-mails sur votre compte sont écrits dans la langue de **Profil** › **Apparence**.',
  ],
  limits: [
    'Une adresse utilisée par un autre compte, ou qu’aucun e-mail ne peut atteindre, est refusée : « Aucun e-mail ne peut arriver à cette adresse. Saisissez une adresse que vous pouvez lire. »',
    'Si le lien est trop ancien ou déjà utilisé, la page dit « Ce lien de vérification est invalide ou a expiré. » Demandez-en un nouveau.',
    'Si les e-mails ne peuvent pas partir pendant un moment, la page dit « Nous ne pouvons pas envoyer d’e-mails pour le moment. Réessayez plus tard. »',
  ],
};

export default article;
