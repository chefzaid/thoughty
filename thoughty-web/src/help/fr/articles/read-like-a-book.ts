import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'read-like-a-book',
  category: 'highlights-and-memories',
  title: 'Lire comme un livre, ou tirer une entrée au hasard',
  summary: 'Relisez vos entrées page par page, depuis la plus ancienne, ou laissez Thoughty en choisir une pour vous.',
  route: '/journal',
  related: ['filters', 'calendar-view', 'highlights', 'on-this-day', 'print-entries'],
  sections: [
    {
      heading: 'Lire comme un livre',
      steps: [
        'Dans le journal, réglez les filtres qui vous plaisent : un tag, un mois, une période de vie, ou aucun pour tout.',
        'Appuyez sur **Lire** dans les outils du journal. La liseuse s’ouvre sur la plus ancienne des entrées affichées par le journal.',
        'Tournez les pages avec **Précédente** et **Suivante**, ou les flèches gauche et droite.',
        'Appuyez sur **Fermer** ou `Échap` pour revenir au journal.',
      ],
      screenshot: {
        id: 'entry-reader',
        alt: 'La liseuse montrant une entrée, Lettre à mon moi futur, avec sa date et son heure, son titre et son texte dans une grande police de livre, et les boutons Précédente et Suivante en dessous.',
        caption: 'La liseuse montre le jour, le titre et le texte, rien d’autre.',
      },
    },
    {
      heading: 'Tirer une entrée au hasard',
      paragraphs: [
        '**Entrée au hasard** choisit une des entrées affichées par le journal et ouvre la liste autour d’elle, l’entrée mise en évidence. Vos filtres restent tels quels. Le bouton devient alors **Une autre**.',
      ],
    },
  ],
  tips: [
    'Dans le calendrier, **Lire ce mois** lit le mois affiché.',
    'L’adresse garde l’entrée que vous lisez : un favori vous ramène à la même page.',
    'Imprimer pendant la lecture imprime l’entrée en cours.',
    'Dans un journal partagé, ou dans **Tous les journaux**, la lecture et l’**Entrée au hasard** comptent les entrées des autres membres, et la lecture montre l’auteur de chacune.',
  ],
  limits: [
    'La liseuse n’a ni boutons de modification, ni tags, ni compteurs : elle sert seulement à lire.',
    'Les capsules temporelles scellées ne sont jamais lues ni tirées au sort.',
  ],
};

export default article;
