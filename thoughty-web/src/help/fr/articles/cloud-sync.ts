import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'cloud-sync',
  category: 'import-and-export',
  title: 'Synchroniser avec Google Drive, OneDrive ou Dropbox',
  summary: 'Envoyez des exports vers votre stockage cloud, à la demande ou selon un calendrier, et importez-en des fichiers.',
  route: '/import-export',
  related: ['export-entries', 'import-files', 'book-versions', 'feature-turned-off'],
  sections: [
    {
      heading: 'Connecter un service cloud',
      steps: [
        'Ouvrez **Profil** et trouvez **Fournisseurs Cloud**.',
        'Appuyez sur **Connecter** à côté de Google Drive, OneDrive ou Dropbox, et autorisez Thoughty sur la page du service.',
      ],
    },
    {
      heading: 'Envoyer maintenant, ou selon un calendrier',
      steps: [
        'Dans le journal, choisissez le journal à synchroniser, ou **Tous les journaux**, puis ouvrez **Données** › **Import/Export**.',
        'Sous **Synchronisation Cloud**, sur la carte d’un service connecté, choisissez le **Format** et appuyez sur **Exporter vers le cloud**.',
        'Sous **Synchronisation programmée**, choisissez la **Fréquence** (toutes les 6 ou 12 heures, chaque jour ou chaque semaine) et le format, puis appuyez sur **Activer la programmation**.',
        '**Synchroniser maintenant** synchronise tout de suite. **Désactiver la programmation** arrête le calendrier.',
      ],
      screenshot: {
        id: 'cloud-sync',
        alt: 'La carte Google Drive avec son bouton Exporter vers le cloud, et sous Synchronisation programmée : la synchronisation active, l’heure de la dernière et de la prochaine, une fréquence quotidienne en JSON avec la visibilité incluse, et les boutons Activer la programmation, Désactiver la programmation et Synchroniser maintenant.',
        caption: 'Google Drive, synchronisé chaque jour en JSON.',
      },
      paragraphs: [
        'Une synchronisation programmée est sautée quand rien n’a changé depuis la dernière. Le fichier porte le nom du journal et la date de votre propre jour.',
      ],
    },
    {
      heading: 'Importer depuis le cloud',
      paragraphs: [
        'Sous **Importer**, **Importer depuis le Cloud** liste les fichiers d’un service connecté : choisissez-en un pour importer ses entrées, comme un fichier de votre appareil.',
      ],
    },
  ],
  tips: [
    'Un livre peut être envoyé directement vers un service connecté avec **Téléverser le livre**.',
  ],
  limits: [
    'Les envois vers le cloud sont des fichiers Texte, JSON ou Markdown.',
    'Un service pour lequel votre serveur n’est pas configuré ne peut pas être connecté, et le dit.',
    'Le serveur peut désactiver la synchronisation cloud. Vos connexions et calendriers sont conservés, et la synchronisation reprend à son retour.',
  ],
};

export default article;
