import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-versions',
  category: 'books-and-memoir',
  title: 'Garder des versions d’un livre et en partager une',
  summary: 'Enregistrez un livre tel qu’il est aujourd’hui, ajoutez des versions au fil de l’écriture, et partagez-en une en privé par un lien.',
  route: '/import-export?section=book',
  related: ['make-a-book', 'book-sources', 'book-preview'],
  sections: [
    {
      heading: 'Enregistrer des versions',
      steps: [
        'Réglez le livre, puis appuyez sur **Enregistrer la première version**.',
        'Plus tard, avec le même journal ou la même recherche enregistrée, appuyez sur **Créer une nouvelle version**. Elle prend les entrées telles qu’elles sont alors.',
      ],
      paragraphs: [
        'L’**Historique des versions** liste chaque version avec son format, sa date, ses chapitres et ses entrées, ce qu’elle ajoute à la précédente, et d’où viennent ses entrées.',
      ],
      screenshot: {
        id: 'book-versions',
        alt: 'L’historique des versions avec la version 2 d’Une année au jardin, qui ajoute une nouvelle entrée et un nouveau chapitre récolte, et la version 1 en dessous, chacune avec un bouton cadenas et un bouton de téléchargement.',
        caption: 'Deux versions du même livre, la plus récente d’abord.',
      },
    },
    {
      heading: 'Télécharger ou partager une version',
      steps: [
        'Appuyez sur le bouton de téléchargement d’une version pour retrouver son fichier, exactement tel qu’il a été fait.',
        'Appuyez sur le cadenas pour la partager en privé : vous obtenez un lien qui permet de télécharger cette version sans compte, jusqu’à ce qu’il expire, épuise ses vues ou que vous le révoquiez.',
      ],
    },
  ],
  tips: [
    'Pour un livre d’entrées choisies, **Reprendre ces entrées** sur une version recharge ses entrées dans le convertisseur, prêtes pour la version suivante.',
  ],
  limits: [
    'Chaque journal, tous les journaux et chaque recherche enregistrée gardent leur propre historique. Supprimer le journal ou la recherche supprime aussi ses versions.',
    'Supprimer une version met fin à ses liens de partage.',
  ],
};

export default article;
