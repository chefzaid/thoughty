import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'markdown',
  category: 'writing',
  title: 'Mettre en forme avec Markdown',
  summary: 'Activez Markdown pour des titres, des listes, des liens, des cases à cocher et des images dans votre texte.',
  route: '/journal',
  related: ['composer', 'attachments', 'editing-and-history', 'open-tasks'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Dans l’éditeur, appuyez sur **MD**. Son info-bulle indique **Markdown activé** une fois qu’il est en marche.',
        'Une barre d’outils apparaît au-dessus du texte. Utilisez-la, ou tapez le Markdown vous-même.',
        'Appuyez de nouveau sur **MD** pour revenir au texte brut.',
      ],
      paragraphs: [
        'Chaque entrée garde son format : vous pouvez mélanger entrées en texte brut et en Markdown.',
      ],
      screenshot: {
        id: 'markdown-editor',
        alt: 'L’éditeur en mode Markdown, avec la barre de mise en forme au-dessus d’un texte qui contient un titre, une liste et des cases à cocher, et l’aperçu à côté.',
        caption: 'L’éditeur Markdown avec « Écrire à côté de l’aperçu » : le texte à gauche, son rendu à droite.',
      },
    },
    {
      heading: 'Ce que vous pouvez écrire',
      steps: [
        '`**gras**` et `*italique*`, ou sélectionnez le texte et appuyez sur `Ctrl+B` ou `Ctrl+I`.',
        '`# Titre` pour un titre, `- ` pour une liste, `1. ` pour une liste numérotée.',
        '`- [ ] Appeler le vélociste` pour une tâche. Dans le journal, vous pouvez la cocher sans ouvrir l’entrée.',
        '`[un lien](https://example.com)` pour un lien, et `> ` pour une citation.',
      ],
    },
    {
      heading: 'Aperçu',
      paragraphs: [
        'Vous commencez sans l’aperçu. Les boutons au bout de la barre changent cela : **Écrire sans l’aperçu**, **Écrire à côté de l’aperçu** ou **Afficher seulement l’aperçu**.',
      ],
    },
  ],
  tips: [
    'Les tâches à faire de toutes vos entrées Markdown, et de celles des journaux partagés avec vous, sont listées dans **Écriture** › **Tâches**.',
    'Avec des images jointes, le bouton **Insérer une des images jointes** de la barre en place une dans votre texte.',
  ],
  limits: [
    'L’éditeur se charge la première fois que vous activez Markdown. En attendant, un champ simple le remplace et garde ce que vous tapez.',
    'Les images d’autres sites ne s’affichent pas : seules les images jointes à l’entrée peuvent être placées dans le texte.',
  ],
};

export default article;
