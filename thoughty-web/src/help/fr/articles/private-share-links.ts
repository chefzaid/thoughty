import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'private-share-links',
  category: 'sharing-and-social',
  title: 'Partager une entrée par un lien privé',
  summary: 'Créez un lien qui permet à une personne de lire une entrée sans compte, aussi longtemps que vous le choisissez, sans la rendre publique.',
  route: '/journal',
  related: ['entry-visibility', 'share-as-image', 'book-versions', 'attachments', 'sharing-paused'],
  sections: [
    {
      heading: 'Créer un lien',
      steps: [
        'Sur l’entrée, ouvrez **Plus d\'actions** › **Partager en privé…**.',
        'Choisissez quand **Le lien expire** : dans 1, 7 ou 30 jours, ou à une date jusqu’à un an plus tard.',
        'Si vous le souhaitez, fixez une **Limite de vues**, une **Note pour vous** pour distinguer vos liens, et choisissez **Afficher l’humeur** et **Afficher les tags** (tous deux masqués sauf si vous les cochez).',
        'Appuyez sur **Créer le lien**, puis sur **Copier le lien** et envoyez-le. Le lien n’est affiché qu’une seule fois.',
      ],
      screenshot: {
        id: 'share-link-dialog',
        alt: 'La fenêtre Partager en privé de l’entrée Un réveil tout doux : Le lien expire réglé sur Dans 7 jours, Limite de vues, Note pour vous, Afficher l’humeur et Afficher les tags, le bouton Créer le lien, et sous Liens actifs un lien Pour maman qui expire le 21 mai 2026, 1 vue sur 3, avec un bouton Révoquer.',
        caption: 'La fenêtre liste aussi les liens actifs de l’entrée.',
      },
    },
    {
      heading: 'Ce que voit le lecteur',
      paragraphs: [
        'Une page avec la date, le titre et le texte de l’entrée, et ses images, vidéos, enregistrements et fichiers, dans la langue et le thème de son navigateur. Rien d’autre de Thoughty, et l’entrée reste hors du fil.',
      ],
    },
    {
      heading: 'Arrêter un lien',
      paragraphs: [
        'Ouvrez de nouveau **Partager en privé…** et appuyez sur **Révoquer** à côté du lien sous **Liens actifs**. Il cesse aussitôt de fonctionner.',
      ],
    },
  ],
  limits: [
    'Un lien cesse de fonctionner quand il expire, a utilisé toutes ses vues ou est révoqué, et définitivement quand l’entrée part à la corbeille. Le lecteur voit alors « Ce lien n’est pas disponible », quelle qu’en soit la raison.',
    'Une capsule temporelle ne peut pas être partagée tant qu’elle est scellée, et les liens d’une entrée verrouillée ne s’ouvrent plus tant qu’elle l’est.',
    'Vous pouvez avoir jusqu’à 100 liens actifs.',
    'Tant que votre serveur a mis le partage en pause, aucun lien ne peut être créé et les lecteurs voient « Le partage est en pause » ; les liens reviennent tels quels ensuite.',
  ],
};

export default article;
