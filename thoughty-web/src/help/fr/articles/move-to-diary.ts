import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'move-to-diary',
  category: 'diaries-and-tags',
  title: 'Déplacer une entrée vers un autre journal',
  summary: 'Rangez une entrée dans le journal où elle a sa place, seule ou avec d’autres.',
  route: '/journal',
  related: ['diaries', 'editing-and-history', 'tags'],
  sections: [
    {
      heading: 'Déplacer une entrée',
      steps: [
        'Sur l’entrée, appuyez sur **Plus d\'actions**, puis **Déplacer vers un journal…**.',
        'La fenêtre indique le journal où se trouve l’entrée. Choisissez le nouveau.',
        'Appuyez sur **Déplacer**.',
      ],
      paragraphs: [
        'Un message indique où l’entrée est allée. Vous pouvez aussi changer le champ **Journal** en modifiant l’entrée.',
      ],
      screenshot: {
        id: 'move-to-diary-dialog',
        alt: 'La fenêtre Déplacer vers un journal qui liste les autres journaux, Voyages et Jardin, avec les boutons Annuler et Déplacer.',
        caption: 'Choisissez le journal, puis appuyez sur Déplacer.',
      },
    },
    {
      heading: 'Déplacer plusieurs entrées',
      steps: [
        'Appuyez sur **Sélectionner** au-dessus de la liste du journal et cochez les entrées.',
        'Dans la barre qui apparaît, choisissez **Déplacer vers le journal** et le journal.',
      ],
    },
  ],
  tips: [
    'Le déplacement ne change que le journal. Le texte, la visibilité, l’historique, les fichiers et les liens de l’entrée restent les mêmes.',
  ],
  limits: [
    'Avec un seul journal, il n’y a nulle part où déplacer : l’action ne s’affiche pas.',
  ],
};

export default article;
