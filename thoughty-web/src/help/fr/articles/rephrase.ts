import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'rephrase',
  category: 'ai',
  title: 'Reformuler un brouillon ou une entrée',
  summary: 'Corrigez la grammaire, peaufinez le style ou réécrivez un texte avec l’IA, en gardant le dernier mot.',
  route: '/journal',
  related: ['auto-tag', 'editing-and-history', 'composer', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Corriger un brouillon avant de l’enregistrer',
      steps: [
        'Écrivez dans l’éditeur, puis appuyez sur **Reformuler**.',
        'Votre brouillon est remplacé par le texte corrigé. Il garde vos mots et ne corrige que la grammaire et la forme.',
      ],
      paragraphs: [
        'S’il n’y avait rien à corriger, l’éditeur le dit et laisse votre texte tel quel.',
      ],
    },
    {
      heading: 'Reformuler une entrée enregistrée',
      steps: [
        'Sur l’entrée, appuyez sur **Reformuler l\'entrée** (les étincelles).',
        'Choisissez **Grammaire et forme seulement**, **Légères améliorations de style** ou **Réécriture complète**.',
        'L’entrée s’ouvre dans l’éditeur avec le nouveau texte. Relisez-le, changez ce que vous voulez, puis enregistrez, ou annulez pour garder l’entrée telle qu’elle était.',
      ],
    },
    {
      heading: 'Reformuler plusieurs entrées à la fois',
      steps: [
        'Appuyez sur **Sélectionner** au-dessus de la liste du journal et cochez les entrées.',
        'Appuyez sur **Reformuler** dans la barre qui apparaît, et choisissez jusqu’où aller.',
        'Les entrées sont réécrites et enregistrées. Un message compte ensuite les entrées changées, laissées telles quelles et non reformulées.',
      ],
    },
  ],
  tips: [
    'Chaque changement enregistré garde le texte précédent dans l’historique de l’entrée : vous pouvez toujours revenir en arrière.',
  ],
  limits: [
    'La reformulation a besoin d’un peu de texte.',
    'Les entrées d’un journal dont l’**IA** est **Désactivée** n’ont pas de **Reformuler l\'entrée**, et une reformulation groupée les laisse telles quelles. Avec **Demander à chaque fois**, vous voyez le texte avant son envoi, et une reformulation groupée les laisse de côté.',
  ],
};

export default article;
