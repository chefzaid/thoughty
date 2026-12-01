import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'attachments',
  category: 'writing',
  title: 'Ajouter des photos et des fichiers',
  summary: 'Joignez des images, des enregistrements, des vidéos, des PDF et des fichiers texte à une entrée.',
  route: '/journal',
  related: ['composer', 'markdown', 'editing-and-history', 'own-model'],
  sections: [
    {
      heading: 'Joindre un fichier',
      steps: [
        'Dans l’éditeur, appuyez sur **Joindre des fichiers** (le trombone).',
        'Choisissez un ou plusieurs fichiers. Chacun s’affiche comme une carte sous le texte.',
        'Appuyez sur **Enregistrer**. Les fichiers sont envoyés avec l’entrée.',
      ],
      paragraphs: [
        'Pour retirer un fichier avant d’enregistrer, survolez sa carte (ou atteignez-la avec Tab) et appuyez sur le × dans son coin.',
      ],
      screenshot: {
        id: 'attachments-composer',
        alt: 'L’éditeur avec deux fichiers joints affichés en cartes sous le texte : une image de potager et un fichier texte avec une liste de graines.',
        caption: 'Les fichiers joints attendent sous le texte jusqu’à l’enregistrement.',
      },
    },
    {
      heading: 'Ce que vous pouvez joindre',
      steps: [
        'Des images, des enregistrements audio, des PDF et des fichiers texte, jusqu’à 5 Mo chacun (les administrateurs de votre serveur peuvent fixer une autre taille : Thoughty indique celle en vigueur quand il refuse un fichier).',
        'Des vidéos MP4, WebM ou QuickTime (`.mov`), jusqu’à 50 Mo chacune, ou la taille fixée par les administrateurs de votre serveur.',
      ],
      paragraphs: [
        'Un fichier d’un autre type, ou trop lourd, n’est pas joint. Le formulaire indique lequel et pourquoi, à côté du bouton.',
      ],
    },
    {
      heading: 'Des images dans le texte',
      paragraphs: [
        'Dans une entrée Markdown, une image peut se placer dans votre texte plutôt qu’en dessous. Appuyez sur **Insérer dans le texte** sur sa carte, ajoutez une courte description pour les personnes qui ne la voient pas, et confirmez.',
      ],
    },
  ],
  tips: [
    'Cliquez sur une carte pour voir le fichier.',
    'Une vidéo s’affiche par une image fixe. Elle ne se charge que lorsque vous lancez la lecture.',
  ],
  limits: [
    'Les fichiers sont privés : ils n’apparaissent jamais dans le fil public, même sur une entrée publique.',
    '**Transcrire l\'audio** transforme un enregistrement en texte avec l’IA : il n’apparaît que si l’IA est activée.',
  ],
};

export default article;
