import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-day-one',
  category: 'import-and-export',
  title: 'Venir de Day One ou de Journey',
  summary: 'Importez un export Day One ou Journey avec ses titres, tags, lieux, photos, enregistrements et vidéos.',
  route: '/import-export?section=import',
  related: ['import-daily-notes', 'import-google-keep', 'import-files', 'diaries', 'import-problems'],
  sections: [
    {
      heading: 'Importer l’export',
      steps: [
        'Dans Day One, exportez vos journaux en JSON (un `.zip`). Dans Journey, exportez un ZIP.',
        'Dans Thoughty, ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Sous **Depuis une autre application**, gardez **Day One ou Journey** et appuyez sur **Choisir un export**.',
        'Vérifiez ce qui a été trouvé : les entrées, les journaux, les photos et enregistrements, et les dates qu’ils couvrent.',
        'Sous **Où placer les entrées ?**, choisissez un seul journal pour tout, ou un journal par journal d’origine.',
        'Appuyez sur **Lancer l’import**, et gardez la page ouverte jusqu’à ce qu’elle dise **Import terminé**.',
      ],
      screenshot: {
        id: 'app-import-preview',
        alt: 'Le panneau Depuis une autre application après la lecture d’un export Day One : 2 entrées, 2 journaux et 1 photo, écrits du 2 avril 2019 au 14 juillet 2023, le choix entre tout dans Personnel et un journal par journal d’origine, et le bouton Lancer l’import.',
        caption: 'L’export est d’abord lu dans votre navigateur ; rien n’est envoyé avant le lancement.',
      },
    },
    {
      heading: 'Ce qui est repris',
      paragraphs: [
        'Chaque entrée garde sa date et son heure, son titre, ses tags, son étoile de favori et son lieu, et l’humeur de Journey. Les photos, enregistrements et vidéos sont joints à leur entrée, et une photo Day One placée dans le texte reste à sa place.',
        'Les entrées importées sont privées. Réimporter le même export plus tard ignore ce qui est déjà là : un import arrêté reprend là où il s’était arrêté.',
      ],
    },
  ],
  tips: [
    '**Arrêter** interrompt l’import. Choisissez de nouveau le même export pour continuer.',
  ],
  limits: [
    'Les photos de plus de 5 Mo sont réduites. Une vidéo de plus de 50 Mo n’est pas importée ; le résumé la liste avec la raison.',
    'L’export est lu dans votre navigateur : seuls les entrées et leurs fichiers sont envoyés à Thoughty.',
  ],
};

export default article;
