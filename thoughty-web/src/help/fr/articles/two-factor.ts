import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'two-factor',
  category: 'privacy-and-account',
  title: 'Activer les codes de double authentification',
  summary: 'Demandez un code à 6 chiffres par e-mail après votre mot de passe, à chaque connexion.',
  route: '/profile',
  related: ['sign-in', 'verify-email', 'pin-lock', 'active-sessions'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** et trouvez **Authentification à deux facteurs** dans la section **Confidentialité**.',
        'Appuyez sur **Activer l\'authentification à deux facteurs**. Thoughty envoie un code à 6 chiffres à votre adresse vérifiée.',
        'Tapez-le dans **Code de vérification** et appuyez sur **Confirmer et activer**. L’état passe à **Activée**.',
      ],
      screenshot: {
        id: 'two-factor-setup',
        alt: 'Le réglage Authentification à deux facteurs, Désactivée, avec le champ Code de vérification, le bouton Confirmer et activer et le message Entrez le code envoyé à votre email vérifié.',
        caption: 'Le code arrive par e-mail ; tapez-le pour activer la double authentification.',
      },
    },
    {
      heading: 'Se connecter avec',
      paragraphs: [
        'Après votre mot de passe, la page de connexion demande le code envoyé à votre e-mail. Il fonctionne pendant 10 minutes et une seule fois ; **Renvoyer le code** en envoie un nouveau.',
      ],
    },
    {
      heading: 'La désactiver',
      steps: [
        'Appuyez sur **Désactiver l\'authentification à deux facteurs**.',
        'Saisissez votre **Mot de passe actuel** et appuyez de nouveau sur **Désactiver l\'authentification à deux facteurs**.',
      ],
    },
  ],
  tips: [
    'Avec la double authentification, réinitialiser un code de verrouillage oublié demande aussi un code reçu par e-mail.',
  ],
  limits: [
    'Elle demande un compte avec mot de passe et une adresse e-mail vérifiée : le profil dit « Les codes par email sont réservés aux comptes avec mot de passe. » ou « Vérifiez votre email avant d\'activer l\'authentification à deux facteurs. »',
    'Les codes arrivent seulement par e-mail : il n’y a pas d’application d’authentification.',
    'Un code faux ou trop ancien dit « Code de vérification invalide ou expiré. »',
  ],
};

export default article;
