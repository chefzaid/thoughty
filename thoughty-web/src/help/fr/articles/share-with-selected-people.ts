import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-with-selected-people',
  category: 'sharing-and-social',
  title: 'Partager une entrée avec des personnes choisies',
  summary: 'Ne laissez lire une entrée qu’à certains de vos abonnés approuvés, un par un ou par une liste enregistrée comme « Famille ».',
  route: '/journal',
  related: ['entry-visibility', 'follow-writers', 'followers-by-approval', 'share-in-a-message'],
  sections: [
    {
      heading: 'Choisir les personnes',
      steps: [
        'Dans la zone d’écriture ou l’éditeur d’entrée, appuyez sur **Partager avec des personnes choisies**, le bouton aux deux personnes à côté du bouton du cadenas. Sur une entrée enregistrée, ouvrez **Plus d\'actions** › **Partager avec des personnes choisies**.',
        'Cochez l’une de **Vos listes**, ou des personnes sous **Abonnés approuvés**, ou les deux.',
        'Appuyez sur **Partager**. L’entrée passe en bleu ciel et porte la mention **Personnes choisies** dans votre journal.',
      ],
      screenshot: {
        id: 'audience-dialog',
        alt: 'La fenêtre Partager avec des personnes choisies : sa règle, Vos listes avec Amis de balade coché (2 personnes), Abonnés approuvés avec maya et sam, et les boutons Annuler et Partager.',
        caption: 'Une liste partage l’entrée avec tous ses membres à la fois.',
      },
    },
    {
      heading: 'Ce que voient vos lecteurs',
      paragraphs: [
        'Chaque personne choisie trouve l’entrée dans son fil avec une petite mention **Partagée avec vous**. Elle peut l’aimer, la commenter, l’enregistrer et en recevoir les notifications, comme pour une entrée publique.',
        'Personne n’est prévenu d’avoir été laissé de côté, et aucun lecteur ne voit qui d’autre vous avez choisi. Vous seul voyez la liste.',
        'Pour changer qui la lit, appuyez de nouveau sur son bouton de visibilité bleu ciel : changez les personnes, ou appuyez sur **Rendre privée**.',
      ],
    },
    {
      heading: 'Garder des listes d’abonnés',
      steps: [
        'Ouvrez **Profil** › **Entrées publiques** › **Listes d’abonnés**.',
        'Appuyez sur **Nouvelle liste**, donnez-lui un nom et cochez ses **Membres**, puis appuyez sur **Créer la liste**.',
      ],
      paragraphs: [
        'Modifier une liste change qui lit chaque entrée partagée avec elle. Supprimer une liste demande d’abord confirmation, et ses membres cessent de lire ces entrées, sauf ceux que vous avez aussi choisis un par un.',
      ],
    },
  ],
  tips: [
    'Dans le journal, sélectionnez plusieurs entrées et appuyez sur **Partager avec des personnes choisies** dans la barre pour toutes les partager avec les mêmes personnes.',
    'La discussion IA que vous partagez sous une telle entrée est lue par les mêmes personnes, et personne d’autre.',
  ],
  limits: [
    'Seuls vos abonnés approuvés peuvent être choisis. Une personne qui cesse de vous suivre, que vous retirez de vos abonnés, ou bloquée dans un sens ou dans l’autre cesse aussitôt de lire l’entrée, et vous suivre de nouveau ne la lui rend pas.',
    'Une entrée partagée ainsi ne compte jamais au classement et n’est jamais montrée à une personne non connectée.',
    'La **Visibilité par défaut** d’un journal ne propose que privé ou public : vous choisissez des personnes entrée par entrée, ou pour plusieurs à la fois depuis **Sélectionner**.',
    'Tant que le partage est en pause, rien ne peut être nouvellement partagé ainsi et les listes sont masquées. Les entrées déjà partagées gardent leurs lecteurs.',
  ],
};

export default article;
