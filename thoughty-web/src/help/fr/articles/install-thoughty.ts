import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'install-thoughty',
  category: 'notifications-and-emails',
  title: 'Installer Thoughty sur votre téléphone ou votre ordinateur',
  summary: 'Ajoutez Thoughty à votre écran d’accueil comme une application, partagez-y depuis d’autres applications, recevez le rappel d’écriture en notification, et sachez ce qu’il ne fait pas encore.',
  route: '/journal',
  related: ['writing-reminder-email', 'offline', 'attachments', 'email-choices', 'the-bell'],
  sections: [
    {
      heading: 'L’installer',
      steps: [
        'Ouvrez Thoughty dans votre navigateur et connectez-vous.',
        'Dans le menu du navigateur, choisissez Installer l’application ou Ajouter à l’écran d’accueil (les mots dépendent du navigateur).',
        'Thoughty s’ouvre depuis sa propre icône, dans sa propre fenêtre.',
      ],
    },
    {
      heading: 'Partager vers Thoughty',
      paragraphs: [
        'Une fois installé, sur les navigateurs qui le permettent (comme Chrome sur Android), Thoughty apparaît dans le menu de partage de votre téléphone. Partagez une page, un lien, du texte, des photos ou des fichiers depuis une autre application : l’éditeur s’ouvre avec eux, en entrée privée du jour, et demande avant de remplacer un brouillon.',
      ],
    },
    {
      heading: 'Le rappel d’écriture en notification',
      paragraphs: [
        'Installé ou non, Thoughty peut afficher le rappel d’écriture en notification sur ce téléphone ou cet ordinateur : activez **Rappel d’écriture sur cet appareil** dans **Profil**. Sur iPhone et iPad, installez d’abord Thoughty et activez-le depuis l’application installée.',
      ],
    },
    {
      heading: 'Sans connexion',
      paragraphs: [
        'Une fois ouvert en ligne sur un appareil, Thoughty s’ouvre aussi sans connexion, et garde votre brouillon sur l’appareil jusqu’à ce qu’il puisse être enregistré.',
      ],
    },
  ],
  limits: [
    'Le rappel d’écriture est la seule notification que Thoughty envoie à un appareil : les notifications de la cloche et les messages restent dans l’application.',
    'Safari sur iPhone ne propose pas Thoughty dans son menu de partage.',
  ],
};

export default article;
