import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'saved-searches',
  category: 'search-and-filters',
  title: 'Enregistrer une recherche',
  summary: 'Gardez une recherche, ses filtres et son journal sous un nom, et retrouvez-les en un clic.',
  route: '/journal',
  related: ['filters', 'search-entries', 'calendar-view', 'book-sources'],
  sections: [
    {
      heading: 'Enregistrer la recherche actuelle',
      steps: [
        'Dans le journal, réglez la recherche, les filtres et le journal voulus, par exemple vos favoris avec le tag « famille » dans le journal Personnel.',
        'Appuyez sur **Recherches enregistrées** dans les outils du journal.',
        'Tapez un **Nom** et appuyez sur **Enregistrer les filtres actuels**. La ligne sous le nom dit ce qui sera enregistré.',
      ],
      screenshot: {
        id: 'saved-searches-dialog',
        alt: 'La fenêtre Recherches enregistrées avec Belles journées dehors, Journal du jardin et Jours difficiles, chacune avec ce qu’elle affiche et un bouton crayon et corbeille, puis le champ Nom et le bouton Enregistrer les filtres actuels.',
        caption: 'Trois recherches enregistrées. Chaque ligne dit le journal et les filtres qu’elle garde.',
      },
    },
    {
      heading: 'Afficher, renommer ou supprimer',
      steps: [
        'Appuyez sur **Recherches enregistrées**, puis sur le nom d’une recherche. Le journal l’affiche, et le bouton porte désormais son nom.',
        'Appuyez sur le crayon pour la renommer, puis sur **Enregistrer le nom**.',
        'Appuyez sur la corbeille pour la supprimer, après confirmation.',
      ],
      paragraphs: [
        'L’adresse du journal nomme la recherche affichée : vous pouvez la mettre en favori ou l’ouvrir sur un autre appareil. Dès que vous changez un filtre, le journal n’affiche plus la recherche enregistrée ; la recherche elle-même est conservée.',
      ],
    },
  ],
  tips: [
    'Une recherche enregistrée peut aussi garder une période de vie et une personne.',
    'Le convertisseur de livres peut faire un livre à partir d’une recherche enregistrée.',
  ],
  limits: [
    'Vous pouvez garder jusqu’à 50 recherches enregistrées.',
    'Supprimer une recherche enregistrée supprime aussi les versions de livre enregistrées à partir d’elle. La confirmation dit combien, pour que vous puissiez les télécharger avant.',
  ],
};

export default article;
