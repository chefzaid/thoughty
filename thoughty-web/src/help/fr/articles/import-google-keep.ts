import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-google-keep',
  category: 'import-and-export',
  title: 'Importer des notes Google Keep',
  summary: 'Reprenez vos notes Keep depuis Google Takeout, avec leurs libellés, leurs listes de cases et leurs images.',
  route: '/import-export?section=import',
  related: ['import-day-one', 'import-daily-notes', 'tags'],
  sections: [
    {
      heading: 'Importer depuis Google Takeout',
      steps: [
        'Sur Google Takeout, exportez Keep. Vous obtenez un `.zip`.',
        'Dans le journal, choisissez le journal où iront les notes, puis ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Sous **Depuis une autre application**, choisissez **Google Keep** et appuyez sur **Choisir un export**.',
        'Vérifiez ce qui a été trouvé, puis appuyez sur **Lancer l’import**.',
      ],
    },
    {
      heading: 'Comment les notes deviennent des entrées',
      paragraphs: [
        'Chaque note devient une entrée Markdown privée, au jour et à l’heure où vous l’avez créée. Son titre reste son titre, ses libellés deviennent des tags, et sa liste de cases devient une liste de tâches : les éléments ouverts apparaissent parmi vos tâches.',
        'Ses images viennent en haut de l’entrée, et ses enregistrements sont joints. Une note archivée reste archivée, et une note épinglée est épinglée tant que votre limite d’entrées épinglées le permet.',
      ],
    },
  ],
  tips: [
    'Réimporter le même Takeout ignore les notes déjà importées.',
  ],
  limits: [
    'Les notes de la corbeille de Keep sont laissées de côté et comptées, comme les notes vides ou illisibles.',
    'La couleur de la note n’est pas gardée, et les notes vocales `.3gp` de Keep ne peuvent pas être gardées.',
    'Un Takeout découpé en plusieurs ZIP s’importe un ZIP à la fois.',
  ],
};

export default article;
