import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-bell',
  category: 'notifications-and-emails',
  title: 'La cloche et ce qu’elle vous signale',
  summary: 'Commentaires, mentions J’aime, nouveaux abonnés, demandes d’abonnement, messages et décisions de modération, dans une seule liste du menu.',
  route: '/journal',
  related: ['messages-notifications', 'quiet-mode', 'likes-and-comments', 'followers-by-approval', 'live-updates', 'writing-reminder-email'],
  sections: [
    {
      heading: 'Ce qui arrive dans la cloche',
      paragraphs: [
        'La cloche à côté de la capture rapide, dans le menu, vous prévient quand quelqu’un commente une de vos entrées publiques, l’aime ou aime votre commentaire, aime ou commente une discussion IA que vous avez partagée sous une entrée, commence à vous suivre, ou demande à vous suivre quand **Abonnés sur approbation** est activé. Les messages non lus y arrivent aussi, une ligne par conversation, tout comme une décision de modération sur une de vos entrées, avec **Contester cette décision**.',
        'Le nombre sur la cloche compte ce qui est arrivé depuis votre dernière ouverture (99+ au-delà de 99).',
      ],
      screenshot: {
        id: 'notifications-bell',
        alt: 'La liste Notifications : ines demande à vous suivre, maya a commenté Balade au bord de la rivière avec son commentaire cité, et sam a aimé Balade au bord de la rivière, tous marqués Nouveau ; puis sam a aimé votre commentaire, et lena vous suit désormais.',
        caption: 'Chaque sorte de notification, de la plus récente à la plus ancienne. Les nouvelles sont marquées Nouveau.',
      },
    },
    {
      heading: 'L’ouvrir',
      steps: [
        'Appuyez sur la cloche. Les 30 notifications les plus récentes s’affichent, de la plus récente à la plus ancienne, et ouvrir la liste les marque toutes comme lues.',
        'Appuyez sur une notification sur une entrée pour l’ouvrir dans le fil avec ses commentaires, et sur **Afficher tout le fil** pour revenir. Un message ouvre sa conversation ; un nouvel abonné n’a pas de lien.',
        'Appuyez sur `Échap` pour fermer la liste.',
      ],
    },
    {
      heading: 'Quand une notification disparaît',
      paragraphs: [
        'Les notifications sont lues à partir des mentions J’aime, des commentaires et des abonnements eux-mêmes : une mention J’aime retirée, un commentaire supprimé ou masqué, un abonnement arrêté ou une entrée rendue privée fait disparaître sa notification. Lire une conversation fait disparaître sa ligne.',
      ],
    },
  ],
  tips: [
    'En mode calme, la cloche affiche un point au lieu du nombre.',
  ],
  limits: [
    'Les notifications restent dans l’application : Thoughty n’envoie ni e-mail ni notification sur téléphone pour elles. Le rappel d’écriture est la seule notification qui peut arriver sur votre téléphone ou votre ordinateur (**Rappel d’écriture sur cet appareil** dans **Profil**).',
    'Rien n’arrive d’une personne que vous avez mise en sourdine ou bloquée, ou qui vous a bloqué.',
    'La cloche n’est pas là tant que votre serveur a mis le partage en pause.',
  ],
};

export default article;
