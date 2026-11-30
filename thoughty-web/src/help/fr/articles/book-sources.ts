import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-sources',
  category: 'books-and-memoir',
  title: 'Faire un livre d’entrées choisies, d’une personne ou d’une recherche',
  summary: 'Construisez un livre avec les entrées que vous choisissez, tout ce que vous avez écrit sur quelqu’un, ou une recherche enregistrée.',
  route: '/journal',
  related: ['make-a-book', 'saved-searches', 'entries-about-someone', 'book-versions'],
  sections: [
    {
      heading: 'À partir d’entrées choisies',
      steps: [
        'Dans le journal, appuyez sur **Sélectionner** au-dessus de la liste et cochez les entrées.',
        'Appuyez sur **Faire un livre** dans la barre qui apparaît. Le convertisseur de livres s’ouvre avec elles.',
        'Retirez ce qui n’a pas sa place, ou **Tout retirer**. Pour en ajouter, choisissez-les dans le journal et appuyez de nouveau sur **Faire un livre**.',
      ],
    },
    {
      heading: 'À partir d’une recherche enregistrée',
      steps: [
        'Enregistrez d’abord une recherche dans le journal, avec ses filtres et son journal.',
        'Dans le convertisseur, réglez **Entrées issues de** sur **Une recherche enregistrée** et choisissez-la.',
      ],
      paragraphs: [
        'Le livre prend ce que la recherche trouve au moment où il est fait : une version suivante ajoute ce que vous avez écrit depuis.',
      ],
    },
    {
      heading: 'Sur quelqu’un que vous mentionnez',
      steps: [
        'Dans le journal, cliquez sur une mention pour ouvrir la vue de la personne.',
        'Appuyez sur **Faire un livre**.',
      ],
      paragraphs: [
        'Le livre rassemble toutes les entrées qui la mentionnent, dans tous vos journaux, grâce à une recherche enregistrée à son nom. Il s’ouvre avec son nom pour titre, des chapitres par année et une dédicace pour elle, que vous pouvez tous changer.',
      ],
    },
  ],
  tips: [
    'Sur la page Mémoires, **Faire de mes mémoires un livre** ouvre le convertisseur sur le journal de vos mémoires, avec un chapitre par chapitre de vie.',
  ],
  limits: [
    'Un livre peut contenir jusqu’à 500 entrées choisies.',
    'Une recherche par sens enregistrée ne peut pas faire un livre, car ses résultats changent d’une fois à l’autre.',
    'Supprimer une recherche enregistrée supprime aussi les versions de livre enregistrées à partir d’elle.',
  ],
};

export default article;
