import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'tags',
  category: 'diaries-and-tags',
  title: 'Organiser avec les tags',
  summary: 'Taguez vos entrées en écrivant, puis renommez, colorez, classez ou supprimez les tags au même endroit.',
  route: '/tags',
  related: ['diaries', 'first-entry', 'composer', 'filters', 'auto-tag', 'find-duplicates'],
  sections: [
    {
      heading: 'Taguer une entrée',
      steps: [
        'Dans l’éditeur ou l’édition d’une entrée, cliquez dans **tags...**.',
        'Tapez un tag. Les tags que vous utilisez déjà sont proposés : choisissez-en un avec les flèches et `Entrée`, ou appuyez sur `Entrée` pour en ajouter un nouveau.',
        'Ajoutez-en autant qu’il faut. Appuyez sur le × d’un tag pour le retirer.',
      ],
    },
    {
      heading: 'Gérer vos tags',
      steps: [
        'Ouvrez **Données** › **Tags**. Chaque tag indique combien d’entrées le portent.',
        'Changez son **Nom** pour le renommer sur toutes les entrées, donnez-lui une **Catégorie** (comme Travail ou Santé) et une **Couleur**.',
        'Appuyez sur **Enregistrer**.',
      ],
      paragraphs: [
        '**Réinitialiser** rend sa couleur et sa catégorie d’origine à un tag. **Supprimer le tag** retire le tag de toutes ses entrées, après confirmation. Les entrées elles-mêmes sont conservées.',
        'Pour préparer un tag avant de l’utiliser, tapez-le sous **Nouveau tag** et appuyez sur **Ajouter le tag**.',
        'Avec un journal partagé, chaque tag compte aussi les entrées de vos coauteurs. Renommer ou supprimer un tag ne change que vos propres entrées ; c’est à vos coauteurs de renommer ou de supprimer un tag qu’eux seuls utilisent.',
        'Avec le Suivi de vie activé, les éléments de vos carnets prennent les mêmes tags : chaque tag les compte aussi, et le renommer ou le supprimer les change avec vos entrées.',
      ],
      screenshot: {
        id: 'tags-page',
        alt: 'La page Tags avec le champ Nouveau tag et, sous Organisation des tags, chaque tag avec son nombre d’entrées et ses champs Nom, Catégorie et Couleur.',
        caption: 'La page Tags. Les changements s’appliquent à toutes vos entrées.',
      },
    },
  ],
  tips: [
    'Dans le journal, **Filtrer par tags...** n’affiche que les entrées portant les tags choisis.',
    '**Organiser les tags du journal** demande à l’IA de proposer un ensemble plus réduit de tags pour tout votre journal. Vous vérifiez chaque changement avant que rien ne soit enregistré.',
  ],
  limits: [
    'Une entrée a besoin d’au moins un tag, sauf si le tag automatique est activé.',
    '**Organiser les tags du journal** utilise l’IA : cela ne marche que si l’IA est activée.',
  ],
};

export default article;
