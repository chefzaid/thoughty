import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'offline',
  category: 'troubleshooting',
  title: 'Thoughty dit que vous êtes hors ligne, ou injoignable',
  summary: 'Continuez à écrire sans connexion, et voyez ce que deviennent votre brouillon et votre session quand Thoughty répond de nouveau.',
  route: '/journal',
  related: ['composer', 'install-thoughty', 'cant-sign-in', 'live-updates'],
  sections: [
    {
      heading: '« Vous êtes hors ligne »',
      paragraphs: [
        'Cet avis s’affiche sous le menu quand votre appareil perd sa connexion, ou quand Thoughty n’a pas pu être joint à son ouverture (pas de connexion, ou le serveur arrêté). Vous pouvez continuer à écrire : l’éditeur garde votre brouillon sur cet appareil et indique « Hors ligne — enregistré sur cet appareil ».',
        'Vos entrées, vos journaux et le reste attendent la connexion, et **Enregistrer** en a besoin.',
      ],
      screenshot: {
        id: 'offline-notice',
        alt: 'L’avis Vous êtes hors ligne, Vous pouvez continuer à écrire : votre brouillon reste sur cet appareil et sera enregistré dès que Thoughty sera de nouveau joignable, au-dessus de l’éditeur avec un brouillon et la ligne Hors ligne — enregistré sur cet appareil.',
        caption: 'Hors ligne, le brouillon est gardé sur cet appareil.',
      },
    },
    {
      heading: 'Quand la connexion revient',
      paragraphs: [
        'Dès que Thoughty répond, votre session est vérifiée, le brouillon est envoyé et tout est relu, tout seul. Si un autre appareil a modifié le brouillon entre-temps, l’éditeur demande quelle version garder.',
        'Si votre session s’est terminée entre-temps (déconnexion ailleurs, ou expiration), la page de connexion revient, et le brouillon reste sur l’appareil pour votre prochaine connexion.',
      ],
    },
    {
      heading: '« Thoughty est injoignable pour le moment »',
      paragraphs: [
        'Cette page s’affiche quand vous êtes toujours connecté mais que Thoughty n’a pas répondu et que cet appareil n’a jamais ouvert votre journal. Votre journal s’ouvre dès que Thoughty répond : il réessaie de lui-même, et **Réessayer** réessaie tout de suite. **Déconnexion** vous déconnecte.',
      ],
    },
  ],
  tips: [
    'Se déconnecter hors ligne vous déconnecte aussitôt, et le serveur en est informé au prochain chargement.',
  ],
  limits: [
    'Thoughty ne s’ouvre hors ligne que sur un navigateur où il a déjà été ouvert en ligne, avec vous connecté.',
    'Les photos et fichiers partagés vers Thoughty hors ligne ne sont pas gardés sur l’appareil : laissez l’onglet ouvert jusqu’à pouvoir enregistrer.',
  ],
};

export default article;
