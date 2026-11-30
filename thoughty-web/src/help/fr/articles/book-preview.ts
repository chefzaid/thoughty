import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-preview',
  category: 'books-and-memoir',
  title: 'Prévisualiser un livre avant de le télécharger',
  summary: 'Voyez les chapitres en un instant, ou tournez les pages du livre exactement comme il s’imprimera.',
  route: '/import-export?section=book',
  related: ['make-a-book', 'book-versions', 'print-entries'],
  sections: [
    {
      heading: 'Vérifier les chapitres',
      paragraphs: [
        '**Aperçu des chapitres** affiche le **Plan du livre** : combien de chapitres et d’entrées il contient, et chaque chapitre avec ses entrées. Il n’utilise pas d’IA : essayez d’autres choix de chapitres librement.',
      ],
    },
    {
      heading: 'Tourner les pages',
      steps: [
        'Appuyez sur **Aperçu du livre**. Le livre est fait avec vos réglages et s’ouvre page par page.',
        'Tournez les pages avec **Page précédente** et **Page suivante**, ou allez à la page de titre, à un chapitre ou à la table des matières avec **Aller à**.',
        'Zoomez, dézoomez, ou **Ajuster la page**.',
        '**Télécharger le PDF** enregistre le livre tel qu’il est montré. **Fermer** vous ramène à vos réglages.',
      ],
      screenshot: {
        id: 'book-preview',
        alt: 'La fenêtre d’aperçu du livre à la page 3, le premier chapitre, avec les boutons de page, la liste Aller à, les boutons de zoom, Télécharger le PDF et Fermer.',
        caption: 'L’aperçu montre le PDF exactement tel qu’il se télécharge.',
      },
    },
  ],
  tips: [
    'Au clavier : les flèches ou Page précédente et Page suivante tournent les pages, Début et Fin vont à la première et à la dernière page, `+` et `-` zooment, et `0` ajuste la page.',
  ],
  limits: [
    'L’aperçu montre toujours l’édition PDF, quel que soit le format choisi.',
    'Avec la prose d’IA, l’aperçu écrit le livre avec l’IA et utilise des jetons. Télécharger ensuite le même livre le réutilise au lieu de le réécrire.',
  ],
};

export default article;
