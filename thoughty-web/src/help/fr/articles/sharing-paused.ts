import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'sharing-paused',
  category: 'troubleshooting',
  title: 'Le partage est en pause',
  summary: 'Pourquoi vous ne pouvez pas rendre une entrée publique ni partager un lien : une pause du partage sur votre serveur, une décision de modération, ou un verrou.',
  route: '/feed',
  related: ['entry-visibility', 'private-share-links', 'moderation-decisions', 'pin-lock', 'feature-turned-off'],
  sections: [
    {
      heading: 'Votre serveur a mis le partage en pause',
      paragraphs: [
        'Le fil quitte le menu, et sa page dit « Le partage est désactivé pour le moment : le fil et les liens privés sont en pause. Rien de ce que vous avez partagé n’a changé, et tout revient quand le partage est réactivé. » Les nouvelles entrées sont enregistrées en privé, une entrée privée ne peut pas devenir publique ni être partagée avec des personnes choisies, et la cloche et les messages ne sont pas là.',
        'Les personnes qui ouvrent un de vos liens privés voient **Le partage est en pause** : « Les liens partagés sont désactivés pour le moment. Celui-ci n’a pas été supprimé : réessayez plus tard. »',
        'Les entrées déjà publiques le restent, et vous pouvez toujours les modifier ou les rendre privées. Tout revient comme avant quand le partage est réactivé.',
      ],
    },
    {
      heading: 'Le partage de votre compte est suspendu',
      paragraphs: [
        '« Le partage est suspendu sur votre compte pour le moment, après une décision de modération (voir vos notifications). Vous pouvez toujours écrire en privé. » La cloche indique ce qui a été décidé, jusqu’à quand, et propose **Contester cette décision**.',
      ],
    },
    {
      heading: 'Une entrée reste privée',
      paragraphs: [
        '« Les journaux et entrées verrouillés restent privés. Retirez d’abord le verrou. » Une entrée verrouillée ne peut pas être partagée, et ses liens ne s’ouvrent plus tant qu’elle est verrouillée. Une capsule temporelle scellée reste privée jusqu’à son ouverture.',
      ],
    },
  ],
  limits: [
    'Seule la personne qui gère votre serveur peut réactiver le partage.',
  ],
};

export default article;
