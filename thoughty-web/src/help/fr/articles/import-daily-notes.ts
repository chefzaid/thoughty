import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-daily-notes',
  category: 'import-and-export',
  title: 'Importer des notes quotidiennes Obsidian ou Logseq',
  summary: 'Transformez un dossier de notes quotidiennes en entrées datées, avec leurs tags, leurs liens vers d’autres jours et leurs images.',
  route: '/import-export?section=import',
  related: ['import-day-one', 'import-google-keep', 'export-entries', 'markdown'],
  sections: [
    {
      heading: 'Importer vos notes',
      steps: [
        'Zippez vos notes quotidiennes : le dossier des notes quotidiennes d’un coffre Obsidian, ou le dossier `journals` d’un graphe Logseq. Le coffre ou le graphe entier marche aussi.',
        'Dans le journal, choisissez le journal où iront les notes, puis ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Sous **Depuis une autre application**, choisissez **Notes quotidiennes (Obsidian, Logseq)** et appuyez sur **Choisir un export**.',
        'Vérifiez combien de notes ont été trouvées et combien sont laissées de côté, puis appuyez sur **Lancer l’import**.',
      ],
    },
    {
      heading: 'Comment les notes deviennent des entrées',
      paragraphs: [
        'Chaque note nommée par son jour, comme `2024-03-14.md` ou `2024_03_14.md`, devient une entrée Markdown privée de ce jour. Ses tags viennent de son en-tête, du `tags::` de Logseq et des `#tags` de son texte.',
        'Un lien vers un autre jour, comme `[[2024-03-13]]`, devient un lien vers l’entrée de ce jour. Les autres liens gardent leur texte. Les images que montre la note restent à leur place ; les enregistrements, vidéos et PDF sont joints.',
      ],
    },
  ],
  tips: [
    'Les dossiers cachés comme `.obsidian` et `.trash` sont ignorés.',
    'Réimporter le même ZIP ignore les notes déjà importées.',
  ],
  limits: [
    'Les notes qui ne portent pas le nom d’un vrai jour, les notes vides et celles de plus de 5 Mo sont laissées de côté et comptées.',
    'Une archive de plus de 50 000 fichiers ou de 200 Mo de notes est trop grande : zippez le dossier des notes quotidiennes seul, ou découpez-la.',
  ],
};

export default article;
