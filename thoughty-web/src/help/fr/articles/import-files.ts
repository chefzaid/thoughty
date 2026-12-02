import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-files',
  category: 'import-and-export',
  title: 'Importer des entrées depuis un fichier',
  summary: 'Importez les entrées d’un fichier texte, JSON ou Markdown, et voyez les doublons avant que rien ne soit enregistré.',
  route: '/import-export?section=import',
  related: ['export-entries', 'import-day-one', 'import-daily-notes', 'cloud-sync', 'import-problems', 'shared-diaries', 'also-in-other-diaries'],
  sections: [
    {
      heading: 'Importer un fichier',
      steps: [
        'Dans le journal, choisissez le journal où iront les entrées.',
        'Ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Appuyez sur **Choisir un fichier** et choisissez un fichier `.txt`, `.json` ou `.md`. Son format est reconnu tout seul.',
        'Lisez l’**Aperçu** : les entrées trouvées, et les doublons d’entrées que vous avez déjà. Gardez **Ignorer les entrées en double** coché pour les laisser de côté.',
        'Appuyez sur **Importer les entrées**.',
      ],
      screenshot: {
        id: 'import-preview',
        alt: 'La section Importer du journal Personnel avec son bouton Choisir un fichier, et un aperçu de 6 entrées trouvées et 2 doublons trouvés, Ignorer les entrées en double coché et le bouton Importer les entrées.',
        caption: 'Rien n’est enregistré avant Importer les entrées.',
      },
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
  ],
  limits: [
    'Un fichier fait jusqu’à 5 Mo.',
    'Un fichier n’apporte que du texte : une entrée importée qui plaçait une image garde la description de l’image.',
    'Si le fichier est refusé, la page dit pourquoi et garde l’aperçu, pour que vous puissiez réessayer.',
  ],
};

export default article;
