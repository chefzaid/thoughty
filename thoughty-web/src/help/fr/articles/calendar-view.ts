import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'calendar-view',
  category: 'search-and-filters',
  title: 'Voir votre journal en calendrier',
  summary: 'Passez le journal en grille du mois, changez de mois et ouvrez un jour ou une entrée.',
  route: '/journal',
  related: ['filters', 'read-like-a-book', 'saved-searches'],
  sections: [
    {
      heading: 'Passer au calendrier',
      steps: [
        'Dans **Écriture** › **Journal**, appuyez sur **Calendrier** au-dessus de vos entrées. **Liste** vous ramène à la liste.',
        'Chaque jour nomme jusqu’à trois entrées, avec leur heure et un émoji d’humeur quand elles en ont, et compte les autres (`+2`).',
        'Changez de mois avec les flèches, le menu des années ou **Aujourd’hui**.',
      ],
      screenshot: {
        id: 'journal-calendar',
        alt: 'Le calendrier de mai 2026, semaines commençant le lundi, avec un titre d’entrée sur plusieurs jours, un cadenas le 11 pour une capsule temporelle scellée et aujourd’hui, le 14, marqué en bleu.',
        caption: 'Un mois d’entrées. Aujourd’hui est marqué en bleu.',
      },
    },
    {
      heading: 'Ouvrir un jour ou une entrée',
      paragraphs: [
        'Cliquez sur un jour pour voir ses entrées dans la liste, avec les autres filtres conservés. Cliquez sur une entrée pour l’ouvrir dans la liste.',
        '**Lire ce mois** ouvre les entrées du mois dans la liseuse, comme un livre.',
      ],
    },
  ],
  tips: [
    'Le calendrier suit le journal et tous les filtres : un tag ou une humeur vous montre les jours où ils apparaissent.',
    'Au clavier, les flèches passent d’un jour à l’autre, `Page précédente` et `Page suivante` changent de mois, et `Entrée` affiche le jour.',
    'L’adresse garde le mois, vous pouvez donc le mettre en favori.',
  ],
  limits: [
    'Sur un téléphone, les jours montrent des points au lieu des titres.',
    'Les entrées de la corbeille n’apparaissent jamais. Une capsule temporelle scellée n’apparaît que sous forme de cadenas.',
    'Les entrées que les autres membres écrivent dans un journal partagé avec vous apparaissent aussi, mais jamais leurs entrées verrouillées ni leurs capsules temporelles scellées.',
  ],
};

export default article;
