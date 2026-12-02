import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'shared-diaries',
  category: 'diaries-and-tags',
  title: 'Écrire un journal à plusieurs',
  summary: 'Partagez un journal avec des auteurs qui vous suivent et que vous suivez : chacun y écrit, et chaque entrée garde qui l’a écrite.',
  route: '/diaries',
  related: ['diaries', 'editing-and-history', 'search-entries', 'meaning-search', 'calendar-view', 'highlights', 'read-like-a-book', 'tags', 'stats-overview', 'make-a-book', 'export-entries', 'import-files', 'recycle-bin', 'mute-and-block', 'download-your-data', 'delete-account'],
  sections: [
    {
      heading: 'Partager un de vos journaux',
      steps: [
        'Ouvrez **Données** › **Gérer les journaux**.',
        'Sur le journal, appuyez sur **Partager** (les deux personnes).',
        'Sous **Auteur à inviter**, choisissez un auteur et appuyez sur **Inviter**. Seuls les auteurs qui vous suivent et que vous suivez sont proposés.',
        'L’auteur est prévenu dans ses notifications et dans **Gérer les journaux**, et choisit **Accepter** ou **Refuser**. D’ici là, il apparaît comme **Invitation envoyée**.',
      ],
      paragraphs: [
        'Un journal accueille 20 auteurs au plus, vous et les invitations en attente compris, sauf si les administrateurs de votre serveur fixent un autre nombre.',
      ],
      screenshot: {
        id: 'shared-diary-members',
        alt: 'Gérer les journaux avec les auteurs du journal Jardin ouverts, sous un lien vers le fonctionnement des journaux partagés : robin (vous) en Propriétaire, maya en Coauteur et sam en Invitation envoyée, avec les boutons Retirer et Annuler l’invitation et la liste Auteur à inviter.',
        caption: 'Les auteurs d’un journal, et l’invitation qui attend une réponse.',
      },
    },
    {
      heading: 'Écrire ensemble',
      paragraphs: [
        'Un journal partagé apparaît dans les onglets de journaux de chaque membre, marqué de deux personnes. Ses entrées sont celles de tous les membres, chacune avec son auteur.',
        'Chaque membre peut écrire, modifier, supprimer et restaurer n’importe quelle entrée du journal, et y ajouter ou en retirer des photos et des enregistrements. Chaque entrée garde qui l’a écrite, et son **Historique** montre qui a fait chaque changement.',
        'Une photo ou un enregistrement que vous ajoutez à l’entrée d’un autre membre fait partie de cette entrée : il appartient à son auteur, comme les mots que vous y ajoutez, et reste avec l’entrée.',
        'Tant que votre journal est ouvert, les entrées que les autres membres écrivent, modifient ou suppriment apparaissent aussitôt, sans recharger la page.',
        'Seul l’auteur d’une entrée décide qui la lit : la modification d’un autre membre la laisse privée, publique ou partagée avec les mêmes personnes. Le lieu où elle a été écrite, son rappel, ses liens de partage et l’IA sur elle restent aussi à son auteur.',
      ],
      screenshot: {
        id: 'shared-diary-journal',
        alt: 'Deux entrées du journal partagé Jardin dans le journal, l’une écrite par maya et l’autre par vous, chacune avec la photo et le nom de son auteur.',
        caption: 'Chaque entrée d’un journal partagé montre qui l’a écrite.',
      },
    },
    {
      heading: 'Retrouver et lier les entrées partagées',
      paragraphs: [
        '**Tous les journaux**, la recherche par mots, la recherche par **Sens** et le calendrier contiennent les entrées des journaux partagés avec vous, chacune avec son auteur.',
        'Un lien vers une entrée d’un journal partagé l’ouvre dans ce journal.',
        'Chaque auteur numérote ses propres entrées d’une journée. Pour renvoyer à l’entrée d’un autre membre, ajoutez son nom : `[[2026-11-21#1@maya]]`. **Écrire une réponse** sur son entrée l’écrit pour vous, et les **Rétroliens** de l’entrée listent les entrées des membres qui y renvoient.',
      ],
    },
    {
      heading: 'Relire et cocher ensemble',
      paragraphs: [
        'Les **Moments forts** (leur **Pensée aléatoire** et **Ce jour-là**), les relectures douces après une journée difficile, la lecture, l’**Entrée au hasard** et **Écriture** › **Tâches** contiennent aussi les entrées des journaux partagés avec vous, chacune avec son auteur. Les capsules, les rappels et les personnes restent ceux de chaque auteur.',
        'Chaque membre peut cocher n’importe quelle tâche d’un journal partagé, depuis **Tâches** ou depuis l’entrée elle-même. Les onglets de **Tâches** comptent les journaux partagés avec vous.',
        'Dans **Données** › **Tags**, chaque tag compte aussi les entrées de vos coauteurs qui le portent. Renommer ou supprimer un tag ne change que vos propres entrées : celles de vos coauteurs gardent leurs tags, propres à chaque auteur. Un tag que seuls vos coauteurs utilisent ne peut pas y être renommé ni supprimé, mais vous pouvez lui donner une couleur et une catégorie, ou le changer sur une entrée.',
      ],
    },
    {
      heading: 'Statistiques, livres et exports du journal entier',
      paragraphs: [
        '**Statistiques** et **Données** › **Import/Export** listent les journaux partagés avec vous parmi leurs onglets.',
        'Choisissez un journal partagé dans **Statistiques** pour le compter en entier : les entrées de tous ses membres que vous pouvez lire, avec ses auteurs à part, et combien d’entrées et de mots chacun a écrits. Votre série, vos objectifs, vos records personnels et les analyses IA ne comptent toujours que vos propres entrées.',
        'Seul le propriétaire exporte un journal partagé en entier ou en fait un livre : ses exports et ses livres contiennent les entrées de tous les membres qu’il peut lire, chacune disant qui l’a écrite. Les entrées scellées et verrouillées des autres membres restent à l’écart, comme les lieux où ils les ont écrites. Aucune IA ne tisse ni n’introduit un tel livre, et une version enregistrée ne peut pas être partagée par lien.',
        'Les exports et les livres d’un coauteur d’un journal partagé contiennent ses propres entrées de ce journal. Il peut aussi y importer : ce qu’il importe est à lui et commence privé.',
        'La synchronisation cloud, l’e-mail Ce jour-là, le récapitulatif mensuel et votre bilan de l’année s’en tiennent à vos propres entrées ; celles que vous avez écrites dans des journaux partagés y figurent quand ils couvrent tous vos journaux.',
      ],
      screenshot: {
        id: 'shared-diary-stats',
        alt: 'Statistiques du journal partagé Jardin : la carte Auteurs de Jardin liste maya et robin (vous), chacun avec une entrée et ses mots, sous une note disant que la série, les objectifs, les records personnels et les analyses IA ne comptent que vos propres entrées.',
        caption: 'Les statistiques d’un journal partagé le comptent en entier, avec la part de chaque auteur.',
      },
    },
    {
      heading: 'Ce que choisit le propriétaire',
      paragraphs: [
        'Le choix d’IA d’un journal partagé est celui de son propriétaire et s’applique aux entrées de tous ses membres : **Partagés avec vous** dans **Gérer les journaux** l’indique. Quand son modèle de départ est l’un de ceux de Thoughty, vos nouvelles entrées y partent de lui aussi ; un modèle créé par le propriétaire reste le sien.',
        'Vos nouvelles entrées dans un journal partagé avec vous commencent privées, quoi que le propriétaire ait choisi pour les siennes.',
      ],
    },
    {
      heading: 'Retirer un auteur ou quitter un journal',
      paragraphs: [
        'Le propriétaire peut **Annuler l’invitation** ou **Retirer** un coauteur. Les entrées que cet auteur a écrites restent dans le journal, au propriétaire, et deviennent privées.',
        'Un coauteur quitte un journal depuis **Partagés avec vous** dans **Gérer les journaux**, avec **Quitter**. Ses entrées restent dans le journal, qui appartient à son propriétaire, et il ne les voit plus : appuyez d’abord sur **Exporter mes entrées** pour en garder une copie.',
      ],
    },
  ],
  tips: [
    'Vos autres journaux ne montrent que ce que vous avez écrit, comme votre série, vos objectifs et les statistiques, livres et exports de tous vos journaux.',
    'Les entrées verrouillées et les capsules temporelles scellées d’un autre membre ne vous apparaissent jamais, pas plus que les entrées d’un auteur que l’un de vous a bloqué.',
    'Une entrée supprimée d’un journal partagé attend dans la corbeille de chaque membre, qui peut la restaurer.',
  ],
  limits: [
    'Votre journal par défaut, un journal verrouillé et le journal de vos mémoires ne peuvent pas être partagés, et un journal partagé ne peut être ni verrouillé, ni devenir votre journal par défaut, ni accueillir vos mémoires.',
    'Bloquer un auteur le retire de vos journaux, et vous des siens.',
    'La recherche par **Sens** n’envoie les entrées d’un autre membre à l’IA qu’avec la clé de Thoughty, jamais avec votre propre clé OpenRouter.',
    'Quand le propriétaire supprime le journal ou son compte, les entrées de chaque coauteur vont dans le journal par défaut de ce coauteur.',
  ],
};

export default article;
