import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'privacy-blur',
  category: 'privacy-and-account',
  title: 'Flouter le texte des entrées quand quelqu’un est à côté',
  summary: 'Floutez d’un coup tout le texte des entrées à l’écran avec un bouton ou un raccourci, et affichez-le aussi vite.',
  route: '/journal',
  related: ['pin-lock', 'the-menu', 'focus-mode', 'sign-in'],
  sections: [
    {
      heading: 'Flouter et afficher',
      steps: [
        'Appuyez sur le bouton en forme d’œil à côté de votre profil dans le menu (**Flouter le texte des entrées**), ou sur `Ctrl+Maj+E` (`Cmd+Maj+E` sur Mac) depuis n’importe quelle page, même en train d’écrire.',
        'Appuyez de nouveau pour afficher le texte.',
      ],
      screenshot: {
        id: 'privacy-blur',
        alt: 'Une carte d’entrée dont l’heure, l’humeur, le tag et le titre restent lisibles et dont le texte est flouté.',
        caption: 'Titres, dates et tags restent lisibles ; le texte est flouté.',
      },
    },
    {
      heading: 'Ce qu’il couvre',
      paragraphs: [
        'Tout texte d’entrée à l’écran : le journal et les résultats de recherche, les Moments forts, la lecture, les mots les plus utilisés des statistiques, le fil, la corbeille, la discussion et les résumés de l’IA, l’aperçu du livre, et les champs où vous écrivez, où seules les lettres sont floutées.',
      ],
    },
  ],
  tips: [
    'Il est désactivé à chaque ouverture de Thoughty, et reste actif quand vous passez d’une page à l’autre.',
    'Avec des entrées verrouillées, afficher de nouveau le texte demande votre code.',
  ],
  limits: [
    'Il cache le texte aux personnes qui regardent votre écran, rien de plus : l’impression n’est jamais floutée, et les lecteurs d’écran lisent toujours le texte.',
  ],
};

export default article;
