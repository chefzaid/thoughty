import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'editing-and-history',
  category: 'writing',
  title: 'Modifier une entrée et voir son historique',
  summary: 'Changez une entrée quand vous voulez. Chaque version précédente est gardée : vous pouvez la lire ou la supprimer.',
  route: '/journal',
  related: ['recycle-bin', 'move-to-diary', 'composer', 'rephrase', 'shared-diaries', 'entry-actions', 'link-entries'],
  sections: [
    {
      heading: 'Modifier une entrée',
      steps: [
        'Dans le journal, trouvez l’entrée et appuyez sur **Modifier** (le crayon en haut à droite de sa carte).',
        'Changez le texte, le titre, les tags, l’humeur ou autre chose.',
        'Appuyez sur **Enregistrer**, ou sur **Annuler** pour la laisser telle quelle.',
      ],
    },
    {
      heading: 'Voir les versions précédentes',
      steps: [
        'Sur l’entrée, appuyez sur **Plus d\'actions** (les trois points).',
        'Choisissez **Voir l\'historique**.',
        'Chaque version précédente est listée, de la plus récente à la plus ancienne, avec sa date et son texte. Appuyez sur la corbeille à côté d’une version pour la supprimer.',
      ],
      paragraphs: [
        'Une entrée jamais modifiée indique **Aucune version précédente**.',
      ],
      screenshot: {
        id: 'entry-history',
        alt: 'La carte d’une entrée avec son historique ouvert en dessous, qui montre une version précédente du texte avec sa date.',
        caption: 'L’historique d’une entrée modifiée une fois.',
      },
    },
  ],
  tips: [
    'À chaque modification enregistrée, la version d’avant rejoint l’historique.',
    'Cocher une tâche depuis le journal est aussi une modification, gardée dans l’historique.',
    'Dans un journal partagé, chaque membre peut modifier une entrée, et chaque version précédente dit qui l’a changée.',
  ],
  limits: [
    'Une capsule temporelle scellée ne peut pas être modifiée avant son ouverture, et n’a pas d’historique.',
  ],
};

export default article;
