import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reread-reminders',
  category: 'highlights-and-memories',
  title: 'Vous rappeler de relire une entrée',
  summary: 'Choisissez un jour, et l’entrée vous attend dans les moments forts jusqu’à ce que vous l’ayez relue.',
  route: '/journal',
  related: ['highlights', 'time-capsules', 'read-like-a-book'],
  sections: [
    {
      heading: 'Créer un rappel',
      steps: [
        'Sur l’entrée, appuyez sur **Plus d\'actions**, puis **Me rappeler de relire…**.',
        'Choisissez **Dans une semaine**, **Dans un mois** ou **Dans un an**, ou n’importe quel jour dans **Jour de relecture**.',
        'Appuyez sur **Me le rappeler**. L’entrée montre maintenant le jour choisi, avec un bouton pour retirer le rappel.',
      ],
      screenshot: {
        id: 'reread-reminder-dialog',
        alt: 'La fenêtre Me rappeler de relire pour l’entrée Balade au bord de la rivière, avec Dans un mois choisi, le jour dans un mois, et les boutons Annuler et Me le rappeler.',
        caption: 'Un rappel pour relire une entrée dans un mois.',
      },
    },
    {
      heading: 'Le jour venu',
      paragraphs: [
        'À partir de ce jour, **Moments forts** montre l’entrée sous **Vous avez demandé à relire ceci**, avec le jour demandé. Elle y reste jusqu’à ce que vous appuyiez sur **Relecture terminée** : un rappel ne passe jamais pendant votre absence.',
      ],
    },
  ],
  tips: [
    'Une entrée a un seul rappel. Choisir un autre jour le remplace.',
  ],
  limits: [
    'Le jour peut aller de demain à dans 50 ans.',
    'Les capsules temporelles scellées ne peuvent pas avoir de rappel.',
    'Les moments forts listent jusqu’à 10 entrées à relire, celles qui attendent depuis le plus longtemps en premier.',
  ],
};

export default article;
