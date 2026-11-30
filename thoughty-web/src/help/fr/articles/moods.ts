import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'moods',
  category: 'stats-and-moods',
  title: 'Noter vos humeurs et les suivre dans le temps',
  summary: 'Donnez une humeur et des ressentis à vos entrées, puis voyez votre humeur mois par mois et les tags des bons et des mauvais jours.',
  route: '/stats',
  related: ['composer', 'stats-overview', 'filters', 'comfort-reads'],
  sections: [
    {
      heading: 'Noter une humeur',
      steps: [
        'Dans l’éditeur, choisissez une humeur sous **Humeur (facultative)**, de **Très basse** à **Très bonne**.',
        'Si vous le souhaitez, nommez quelques ressentis sous **Ressentis (facultatifs)** : choisissez-les dans la liste ou tapez les vôtres.',
        'Enregistrez l’entrée. Vous pourrez changer son humeur plus tard en la modifiant.',
      ],
    },
    {
      heading: 'Voir vos humeurs',
      paragraphs: [
        'Ouvrez **Analyses** › **Statistiques** et descendez jusqu’à **Humeurs notées**. Vous y trouvez votre **Humeur moyenne**, le nombre d’**Entrées avec une humeur**, votre **Humeur au fil du temps** mois par mois, votre **Humeur par jour de la semaine** et les **Ressentis les plus fréquents**.',
        'En dessous, **Tags et humeurs** liste les tags de la plupart de vos bons jours et de la plupart de vos jours difficiles. Cliquez sur un tag pour voir ses entrées.',
      ],
      screenshot: {
        id: 'stats-moods',
        alt: 'La carte Humeurs notées : une humeur moyenne Bonne, une courbe de l’humeur moyenne de chaque mois sur un an, la moyenne de chaque jour de la semaine et les ressentis les plus nommés.',
        caption: 'Une année d’humeurs, d’après ce que vous avez choisi pour chaque entrée.',
      },
    },
  ],
  tips: [
    'Dans le journal, **Filtrer par humeur** n’affiche que les entrées d’une humeur donnée, comme **Basse ou très basse**.',
    'Le bilan de l’année trace l’humeur de votre année à partir des humeurs notées.',
  ],
  limits: [
    'Les humeurs viennent seulement de ce que vous choisissez. Aucune IA ne les lit, et les entrées sans humeur sont laissées de côté.',
    'Un tag présent sur une seule entrée est laissé hors de **Tags et humeurs** : une seule entrée en dit peu.',
  ],
};

export default article;
