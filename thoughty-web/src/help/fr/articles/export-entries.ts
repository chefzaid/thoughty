import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'export-entries',
  category: 'import-and-export',
  title: 'Exporter vos entrées',
  summary: 'Téléchargez un journal ou tout votre journal en texte, JSON, Markdown, CSV, en document, ou en dossier avec vos fichiers.',
  route: '/import-export?section=export',
  related: ['import-files', 'download-your-data', 'cloud-sync', 'make-a-book', 'shared-diaries'],
  sections: [
    {
      heading: 'Télécharger un export',
      steps: [
        'Dans le journal, choisissez le journal dans les onglets, ou **Tous les journaux** pour tout.',
        'Ouvrez **Données** › **Import/Export**. La section **Exporter** nomme le journal qu’elle exportera.',
        'Choisissez le **Format**.',
        'Cochez **Inclure la visibilité** pour garder si chaque entrée est publique ou privée, et, pour le JSON, **Inclure les lieux** pour garder les lieux de vos entrées.',
        'Appuyez sur **Télécharger**.',
      ],
      screenshot: {
        id: 'export-section',
        alt: 'La section Exporter du journal Personnel, avec le format JSON, les cases Inclure la visibilité et Inclure les lieux, et le bouton Télécharger.',
        caption: 'L’export d’un journal, en JSON.',
      },
    },
    {
      heading: 'Quel format choisir',
      paragraphs: [
        'Texte, JSON, Markdown et CSV gardent vos entrées en texte, à conserver ou à importer ailleurs ; Thoughty réimporte chacun d’eux. Une image placée dans une entrée reste une référence au fichier, pas l’image elle-même. Le CSV en garde le plus : avec ses colonnes favori et archivé, il ramène chaque entrée telle qu’elle était, sauf ses fichiers et son lieu.',
        'PDF, EPUB et HTML font un document à lire, regroupé par mois, avec les images que vos entrées placent dans leur texte.',
        '**Dossier Markdown avec pièces jointes (.zip)** fait un fichier Markdown par entrée, dans un dossier par journal et par année, avec vos fichiers à côté. Il s’ouvre tel quel dans des éditeurs comme Obsidian, et Thoughty le réimporte en entier, fichiers compris.',
      ],
    },
  ],
  tips: [
    'L’export d’un journal partagé dont vous êtes propriétaire contient les entrées de tous ses membres que vous pouvez lire, chacune disant qui l’a écrite ; celui d’un coauteur, comme la synchronisation cloud, contient ses propres entrées.',
    'Chaque fichier porte le nom du journal et la date de votre propre jour.',
    'La mise en page d’un export Texte suit les **Paramètres de format** plus bas sur la page, que les imports utilisent aussi.',
  ],
  limits: [
    'Seul le JSON garde les lieux, et seulement si vous cochez **Inclure les lieux**.',
    'Un dossier Markdown contient les vidéos jusqu’à 2 Go en tout. Son README liste celles laissées de côté, à télécharger depuis l’application.',
    'Les documents (PDF, EPUB, HTML) intègrent les images jusqu’à 5 Mo chacune et 25 Mo en tout, montrent une vidéo par une image fixe et laissent les autres fichiers de côté.',
  ],
};

export default article;
