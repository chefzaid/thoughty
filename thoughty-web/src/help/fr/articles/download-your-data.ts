import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'download-your-data',
  category: 'import-and-export',
  title: 'Télécharger toutes vos données',
  summary: 'Récupérez tout ce que Thoughty garde sur vous dans un fichier JSON, et sachez ce qu’il laisse de côté.',
  route: '/profile',
  related: ['export-entries', 'recycle-bin', 'ai-key-and-models', 'delete-account', 'what-is-encrypted', 'shared-diaries'],
  sections: [
    {
      heading: 'Le télécharger',
      steps: [
        'Ouvrez **Profil** et trouvez la section **Confidentialité**.',
        'Appuyez sur **Télécharger mes données**. Un fichier JSON est enregistré sur votre appareil.',
      ],
    },
    {
      heading: 'Ce qu’il contient',
      policyLinks: [
        { label: 'Ce que Thoughty stocke', section: 'privacy-data' },
        { label: 'Ce qui reste dans votre navigateur', section: 'privacy-device' },
      ],
      paragraphs: [
        'Vos entrées, y compris celles de la corbeille et les capsules temporelles scellées, leurs versions précédentes, les informations sur vos fichiers, vos réglages, vos journaux et vos tags, vos mémoires, vos personnes, vos périodes de vie, vos recherches enregistrées, les événements d’agenda importés, votre brouillon, les liens privés que vous avez créés, vos discussions avec l’IA sur vos entrées, vos données sociales (dont les discussions IA partagées sous vos entrées) et l’activité du compte de l’année passée.',
      ],
    },
    {
      heading: 'Ce qu’il laisse de côté',
      paragraphs: [
        'Votre mot de passe, vos sessions et jetons, votre clé d’IA personnelle, vos connexions cloud, et les discussions avec l’IA d’un journal réglé sur **Mon propre modèle uniquement**, qui restent dans votre navigateur. Les fichiers eux-mêmes n’y sont pas, seulement leurs informations : exportez un **Dossier Markdown avec pièces jointes (.zip)** pour les avoir.',
      ],
    },
  ],
  tips: [
    'Le téléchargement de vos données apparaît dans l’activité du compte.',
    'Il liste les journaux partagés dont vous êtes propriétaire ou où vous écrivez, et contient les entrées que vous y avez écrites ; celles d’un autre membre sont les siennes.',
  ],
  limits: [
    'C’est un fichier à garder ou à lire, pas à importer : pour déplacer vos entrées, utilisez un export.',
  ],
};

export default article;
