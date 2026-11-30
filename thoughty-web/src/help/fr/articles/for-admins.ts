import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'for-admins',
  category: 'moderation',
  title: 'Pour les administrateurs : la page de modération',
  summary: 'Lisez les entrées signalées, décidez pour chacune, et levez une restriction.',
  route: '/moderation',
  related: ['report-an-entry', 'moderation-decisions', 'appeal-a-decision'],
  sections: [
    {
      heading: 'Les signalements',
      paragraphs: [
        'Les administrateurs trouvent **Social** › **Modération**. La page liste les entrées qui ont des signalements ouverts, les plus graves d’abord, chacune avec son texte et son auteur, les **Raisons données**, le nombre de lecteurs qui l’ont signalée, le **Pré-examen par l’IA** de chaque signalement et les notes des lecteurs, jamais qui a signalé.',
      ],
      screenshot: {
        id: 'moderation-page',
        alt: 'Une entrée signalée d’ines : Gravité faible, Signalée par 2 lecteurs, Publique ; son texte ; Raisons données (Spam : 2) ; le pré-examen par l’IA de chaque signalement, l’un non examiné ; une note d’un lecteur ; et la Décision avec Donner suite aux signalements choisi, Raison communiquée à l’auteur, les Mesures et le bouton Donner suite.',
        caption: 'Une entrée signalée, prête pour une décision.',
      },
    },
    {
      heading: 'Décider',
      steps: [
        'Choisissez **Classer les signalements**, ou **Donner suite aux signalements**.',
        'Pour y donner suite, choisissez la **Raison communiquée à l’auteur** et une ou plusieurs mesures : **Demander à l’auteur de la rendre privée** avant une date, la masquer ou la retirer **Dans le fil**, **Suspendre les partages de l’auteur** jusqu’à une date, ou **Exclure l’auteur des partages définitivement**.',
        'Appuyez sur **Donner suite** ou **Classer**.',
      ],
      paragraphs: [
        'Chaque décision est consignée avec l’administrateur qui l’a prise, et l’auteur en est prévenu dans sa cloche.',
      ],
    },
    {
      heading: 'Lever une restriction',
      steps: [
        'Sous **Auteurs restreints**, trouvez l’auteur.',
        'Appuyez sur **Lever la restriction** et écrivez pourquoi, par exemple une contestation retenue. La note reste dans le journal de modération, pour les administrateurs seuls.',
      ],
      paragraphs: [
        'L’auteur peut de nouveau partager aussitôt et en est prévenu. Les entrées masquées ou retirées par la modération le restent.',
      ],
    },
  ],
  limits: [
    'Une suspension et une exclusion ne peuvent pas être choisies ensemble.',
    'La page de modération reste disponible pendant que le partage est en pause.',
  ],
};

export default article;
