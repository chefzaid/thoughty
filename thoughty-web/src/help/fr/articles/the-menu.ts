import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-menu',
  category: 'getting-started',
  title: 'Se repérer dans le menu',
  summary: 'La barre en haut de chaque page : quatre groupes de pages, et vos outils à droite.',
  route: '/journal',
  related: ['first-entry', 'diaries', 'recycle-bin', 'stats-overview', 'privacy-blur', 'the-bell', 'quick-capture', 'open-tasks', 'your-profile'],
  sections: [
    {
      heading: 'Les quatre groupes',
      paragraphs: [
        'Chaque groupe est un bouton. Appuyez dessus pour ouvrir une courte liste de pages, puis choisissez-en une. Le groupe de la page où vous êtes est mis en évidence.',
        'Les administrateurs de votre serveur ont un cinquième groupe, **Administration**, avec les pages de modération, d’IA et de réglages de l’app.',
      ],
      steps: [
        '**Écriture** : **Journal**, **Mémoires** et **Tâches** (les tâches à faire de vos entrées).',
        '**Social** : **Fil public**, **Messages** et **Personnes**.',
        '**Analyses** : **Statistiques** et **Bilan de l’année**.',
        '**Données** : **Gérer les journaux**, **Tags**, **Import/Export** et la **Corbeille**.',
      ],
      screenshot: {
        id: 'menu-data-group',
        alt: 'Le menu du haut avec le groupe Données ouvert, qui liste Gérer les journaux, Tags, Import/Export et Corbeille.',
        caption: 'Le groupe Données ouvert. Le même panneau s’ouvre sous chaque groupe.',
      },
    },
    {
      heading: 'Les boutons de droite',
      paragraphs: [
        'De gauche à droite : **Notifications** (la cloche), **Capture rapide** (l’éclair, pour une note privée rapide), **Flouter le texte des entrées** (l’œil, quand quelqu’un passe), le centre d’aide (le point d’interrogation), votre **Profil** avec votre photo et votre nom, et **Déconnexion**.',
        'Le logo **Thoughty** vous ramène toujours à votre journal.',
      ],
    },
    {
      heading: 'Au clavier',
      paragraphs: [
        'Appuyez sur `Tab` pour atteindre un groupe, puis sur `Entrée` pour l’ouvrir. `Échap` ferme le panneau et vous remet sur son bouton.',
        'Certains raccourcis marchent depuis n’importe quelle page : `Ctrl+Maj+Espace` ouvre la capture rapide et `Ctrl+Maj+E` floute ou affiche le texte des entrées (`Cmd` au lieu de `Ctrl` sur Mac).',
      ],
    },
  ],
  tips: [
    'Sur un écran étroit, les groupes passent sur une deuxième ligne, deux par deux sur un téléphone, et un panneau s’ouvre sur toute la largeur du menu.',
  ],
  limits: [
    '**Fil public** et **Messages** ne s’affichent pas tant que le partage public est désactivé sur votre serveur.',
  ],
};

export default article;
