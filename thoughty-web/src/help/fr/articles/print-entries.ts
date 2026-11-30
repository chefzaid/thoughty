import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'print-entries',
  category: 'books-and-memoir',
  title: 'Imprimer une entrée ou une journée',
  summary: 'Imprimez une entrée ou toute une journée sur des pages blanches et nettes, ou enregistrez-les en PDF.',
  route: '/journal',
  related: ['make-a-book', 'read-like-a-book', 'year-in-review'],
  sections: [
    {
      heading: 'Imprimer',
      steps: [
        'Sur une entrée, ouvrez **Plus d\'actions** et choisissez **Imprimer**. Pour toute une journée, appuyez sur l’imprimante à côté de la date du jour dans la liste (**Imprimer cette journée**).',
        'Sous **Imprimer aussi**, gardez ou décochez **Humeur et ressentis** et **Tags**.',
        'Appuyez sur **Imprimer**. La fenêtre d’impression de votre navigateur s’ouvre ; vous pouvez aussi y enregistrer un PDF.',
      ],
      screenshot: {
        id: 'print-dialog',
        alt: 'La fenêtre Imprimer cette entrée pour Un réveil tout doux, avec Humeur et ressentis et Tags cochés sous Imprimer aussi, et les boutons Annuler et Imprimer.',
        caption: 'Choisissez ce qui s’imprime avec l’entrée.',
      },
    },
  ],
  tips: [
    'Les pages montrent la date, le titre, le texte et les images dans la police de vos entrées, en noir sur blanc quel que soit votre thème. Les autres fichiers s’impriment comme une ligne avec leur nom.',
  ],
  limits: [
    'Les capsules temporelles scellées ne sont jamais imprimées.',
    'L’impression se fait dans votre navigateur ; rien n’est envoyé à Thoughty, sauf la demande des images.',
  ],
};

export default article;
