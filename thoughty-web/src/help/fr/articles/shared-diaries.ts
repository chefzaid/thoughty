import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'shared-diaries',
  category: 'diaries-and-tags',
  title: 'Écrire un journal à plusieurs',
  summary: 'Partagez un journal avec des auteurs qui vous suivent et que vous suivez : chacun y écrit, et chaque entrée garde qui l’a écrite.',
  route: '/diaries',
  related: ['diaries', 'editing-and-history', 'recycle-bin', 'mute-and-block', 'download-your-data', 'delete-account'],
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
        'Un journal accueille 20 auteurs au plus, vous et les invitations en attente compris.',
      ],
      screenshot: {
        id: 'shared-diary-members',
        alt: 'Gérer les journaux avec les auteurs du journal Jardin ouverts : robin (vous) en Propriétaire, maya en Coauteur et sam en Invitation envoyée, avec les boutons Retirer et Annuler l’invitation et la liste Auteur à inviter.',
        caption: 'Les auteurs d’un journal, et l’invitation qui attend une réponse.',
      },
    },
    {
      heading: 'Écrire ensemble',
      paragraphs: [
        'Un journal partagé apparaît dans les onglets de journaux de chaque membre, marqué de deux personnes. Ses entrées sont celles de tous les membres, chacune avec son auteur.',
        'Chaque membre peut écrire, modifier, supprimer et restaurer n’importe quelle entrée du journal. Chaque entrée garde qui l’a écrite, et son **Historique** montre qui a fait chaque changement.',
        'Seul l’auteur d’une entrée décide qui la lit : la modification d’un autre membre la laisse privée, publique ou partagée avec les mêmes personnes. Le lieu où elle a été écrite, son rappel, ses liens et l’IA sur elle restent aussi à son auteur.',
      ],
      screenshot: {
        id: 'shared-diary-journal',
        alt: 'Deux entrées du journal partagé Jardin dans le journal, l’une écrite par maya et l’autre par vous, chacune avec la photo et le nom de son auteur.',
        caption: 'Chaque entrée d’un journal partagé montre qui l’a écrite.',
      },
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
    'Vos autres journaux et **Tous les journaux** ne montrent que ce que vous avez écrit, comme votre recherche, vos statistiques, votre série et vos exports.',
    'Une entrée supprimée d’un journal partagé attend dans la corbeille de chaque membre, qui peut la restaurer.',
  ],
  limits: [
    'Votre journal par défaut, un journal verrouillé et le journal de vos mémoires ne peuvent pas être partagés, et un journal partagé ne peut être ni verrouillé ni devenir votre journal par défaut.',
    'Bloquer un auteur le retire de vos journaux, et vous des siens.',
    'Quand le propriétaire supprime le journal ou son compte, les entrées de chaque coauteur vont dans le journal par défaut de ce coauteur.',
  ],
};

export default article;
