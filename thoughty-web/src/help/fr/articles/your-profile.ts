import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'your-profile',
  category: 'privacy-and-account',
  title: 'Votre nom, votre photo et votre profil',
  summary: 'Choisissez votre nom et votre photo, et les informations personnelles que vous seul voyez, en haut de votre profil.',
  route: '/profile',
  related: ['verify-email', 'language-and-theme', 'reading-comfort', 'leaderboard', 'download-your-data'],
  sections: [
    {
      heading: 'Votre photo',
      steps: [
        'Ouvrez **Profil** (votre photo et votre nom, à droite du menu).',
        'Appuyez sur **Changer la photo de profil**, sur la photo ronde en haut.',
        'Choisissez une image (jusqu’à 5 Mo), puis faites-la glisser et utilisez **Zoom** pour la cadrer dans le cercle.',
        'Appuyez sur **Enregistrer** dans la fenêtre, puis sur **Enregistrer** en bas de la page.',
      ],
      paragraphs: [
        'Votre photo apparaît dans le menu, à côté de votre nom dans le fil public, et sur vos entrées d’un journal que vous partagez avec d’autres auteurs. Sans photo, la première lettre de votre nom la remplace.',
      ],
    },
    {
      heading: 'Vos informations personnelles',
      steps: [
        'Sous **Informations personnelles**, remplissez ce que vous voulez : votre **Nom complet**, une courte **Biographie**, votre **Date de naissance** et votre **Genre**. Tout est facultatif.',
        'Appuyez sur **Enregistrer** en bas de la page.',
      ],
      screenshot: {
        id: 'profile-personal',
        alt: 'Le haut de la page Profil : la photo ronde de Robin, encore la première lettre du nom, avec @robin, le badge Vérifié et Membre depuis 2026, puis la section Informations personnelles avec les champs Nom complet, Biographie, Email, Date de naissance et Genre, la date encore vide.',
        caption: 'Votre photo et les informations en haut de votre profil.',
      },
      paragraphs: [
        'Votre nom complet apparaît en haut de votre profil et dans le menu. Dans le fil public et les messages, les autres auteurs voient votre nom d’utilisateur.',
      ],
    },
    {
      heading: 'Votre adresse e-mail',
      paragraphs: [
        'Le champ **Email** montre l’adresse de votre compte, et ne se change pas là. Un badge **Vérifié** à côté de votre nom indique qu’elle est confirmée.',
      ],
    },
  ],
  tips: [
    '« Membre depuis », sous votre nom, donne l’année de votre première entrée.',
    'Chaque autre réglage du profil, d’**Apparence** à **Configuration IA**, a son propre article.',
  ],
  limits: [
    'Votre biographie, votre date de naissance et votre genre sont gardés avec vos réglages et ne sont montrés à personne d’autre. Ils figurent dans le téléchargement de vos données.',
    'Votre photo, votre nom et vos informations ne sont gardés qu’une fois que vous appuyez sur **Enregistrer**.',
  ],
};

export default article;
