import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'language-and-theme',
  category: 'privacy-and-account',
  title: 'Choisir la langue et le thème',
  summary: 'Choisissez le français, l’anglais ou l’espagnol et un affichage clair ou sombre, avant de vous connecter et dans votre profil.',
  route: '/profile',
  related: ['create-account', 'sign-in', 'quiet-mode', 'email-choices', 'reading-comfort'],
  sections: [
    {
      heading: 'Avant de vous connecter',
      paragraphs: [
        'Les pages publiques (l’accueil, la connexion et l’inscription, le centre d’aide, Contact et les autres) suivent la langue de votre navigateur et le mode clair ou sombre de votre système.',
      ],
      steps: [
        'Utilisez **EN**, **FR** ou **ES** dans la barre en haut de la page pour changer de langue.',
        'Utilisez le bouton soleil ou lune à côté (**Utiliser le thème clair** ou **Utiliser le thème sombre**) pour changer d’affichage.',
      ],
    },
    {
      heading: 'Dans votre compte',
      steps: [
        'Ouvrez **Profil** › **Apparence**.',
        'Choisissez la **Langue** et le **Thème**, et si vous voulez la police et le confort de lecture.',
        'Appuyez sur **Enregistrer**. Ces réglages vous suivent sur tous vos appareils.',
      ],
    },
  ],
  tips: [
    'Un nouveau compte démarre dans la langue et le thème dans lesquels la page d’inscription s’affichait.',
    'Les e-mails sur votre compte, et ceux que vous choisissez, sont écrits dans la langue de votre profil.',
  ],
  limits: [
    'Le choix fait avant la connexion est gardé dans ce navigateur seulement et n’est envoyé nulle part. Une fois connecté, les réglages de votre profil l’emportent.',
    'Le centre d’aide et les autres pages publiques ont une adresse par langue (`/fr/help` en français, `/es/help` en espagnol) : c’est l’adresse qui décide de la langue d’affichage.',
  ],
};

export default article;
