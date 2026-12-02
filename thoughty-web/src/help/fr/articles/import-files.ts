import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-files',
  category: 'import-and-export',
  title: 'Importer des entrées depuis un fichier',
  summary: 'Importez les entrées d’un fichier texte, JSON ou Markdown, ou de l’export CSV ou de l’archive Markdown de Thoughty, et voyez les doublons avant que rien ne soit enregistré.',
  route: '/import-export?section=import',
  related: ['export-entries', 'import-day-one', 'import-daily-notes', 'cloud-sync', 'import-problems', 'shared-diaries', 'also-in-other-diaries'],
  sections: [
    {
      heading: 'Importer un fichier',
      steps: [
        'Dans le journal, choisissez le journal où iront les entrées.',
        'Ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Appuyez sur **Choisir un fichier** et choisissez un fichier `.txt`, `.json` ou `.md`, un fichier `.csv` exporté par Thoughty, ou l’archive Markdown `.zip` exportée par Thoughty. Son format est reconnu tout seul.',
        'Lisez l’**Aperçu** : les entrées trouvées, les doublons d’entrées que vous avez déjà et, pour une archive, les fichiers à joindre. Gardez **Ignorer les entrées en double** coché pour laisser les doublons de côté.',
        'Appuyez sur **Importer les entrées**.',
      ],
      screenshot: {
        id: 'import-preview',
        alt: 'La section Importer du journal Personnel avec les fichiers qu’elle prend, un lien vers ce que ramène chaque import et son bouton Choisir un fichier, et un aperçu de 6 entrées trouvées et 2 doublons trouvés, Ignorer les entrées en double coché et le bouton Importer les entrées.',
        caption: 'Rien n’est enregistré avant Importer les entrées.',
      },
    },
    {
      heading: 'Réimporter un export Thoughty en entier',
      paragraphs: [
        'Thoughty importe chaque export qu’il produit sous forme de fichier. L’export CSV revient avec la date, l’heure, le titre, l’humeur et les ressentis, le journal et les autres journaux, les tags, la visibilité (si elle a été exportée), les marques favori et archivé, le format et le texte de chaque entrée, ses listes de tâches comprises. Seul le fichier CSV de Thoughty est lu : un fichier CSV d’ailleurs est refusé, car sa première ligne n’est pas l’en-tête qu’écrit Thoughty.',
        'Le **Dossier Markdown avec pièces jointes (.zip)** revient avec tout cela et les fichiers des entrées : images, enregistrements avec leur transcription, vidéos et documents sont joints de nouveau à leurs entrées, et une image que le texte plaçait est placée de nouveau. Un fichier d’un type que Thoughty ne garde pas, ou au-delà de la taille maximale de son type, est laissé de côté, et le résumé le compte.',
      ],
    },
    {
      heading: 'Accorder la mise en page d’un fichier texte',
      paragraphs: [
        'Un fichier texte doit dire où commence chaque entrée, sa date et ses tags. Sous **Paramètres de format**, réglez le **Format de date**, les séparateurs, les crochets des tags et la place des **Titres des entrées** pour correspondre à votre fichier, puis appuyez sur **Enregistrer les paramètres**. Un export Texte utilise la même mise en page : un fichier exporté de Thoughty s’importe tel quel.',
      ],
    },
  ],
  tips: [
    'Vous pouvez importer dans un journal partagé avec vous : les entrées que vous importez sont les vôtres et commencent privées.',
    'Un export JSON de Thoughty revient avec les dates, les tags et le format des entrées.',
    'Un export Thoughty remet une entrée dans les autres journaux où elle était montrée, en créant les journaux qui vous manquent ; le résumé dit combien.',
    'Une archive ouverte puis enregistrée dans une autre application s’importe toujours, tant que chaque entrée garde son en-tête.',
  ],
  limits: [
    'Un fichier fait jusqu’à 5 Mo, et une archive Markdown (.zip) jusqu’à 50 Mo (un administrateur peut fixer moins). Pour un grand journal, exportez un journal à la fois.',
    'Seule l’archive Markdown apporte des fichiers : depuis un fichier texte, JSON, Markdown ou CSV, une entrée qui plaçait une image garde la description de l’image.',
    'Aucun fichier ne dit avec qui une entrée était partagée, quand une capsule temporelle s’ouvre ni qui a écrit une entrée d’un journal partagé : une entrée partagée avec certaines personnes revient privée, une entrée scellée revient ouverte, et chaque entrée importée est la vôtre.',
    'Les lieux ne reviennent que d’un export JSON, et seulement s’il a été fait avec **Inclure les lieux**.',
    'Si le fichier est refusé, la page dit pourquoi et garde l’aperçu, pour que vous puissiez réessayer.',
  ],
};

export default article;
