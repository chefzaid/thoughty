import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-feed',
  category: 'sharing-and-social',
  title: 'Lire le fil public',
  summary: 'Les entrées publiques des autres auteurs, les personnes et sujets que vous suivez, vos propres entrées publiques et celles que vous avez enregistrées, en quatre onglets.',
  route: '/feed',
  related: ['follow-writers', 'likes-and-comments', 'saved-entries', 'mute-and-block', 'leaderboard', 'report-an-entry'],
  sections: [
    {
      heading: 'Les quatre onglets',
      paragraphs: [
        'Ouvrez **Social** › **Fil public**. **Communauté** montre les entrées publiques de tous les auteurs, les plus récentes d’abord, et en charge d’autres à mesure que vous faites défiler. **Abonnements** garde celles des auteurs et des sujets que vous suivez. **Mes entrées publiques** montre les vôtres telles que les autres les voient, et **Enregistrées** les entrées que vous avez enregistrées.',
        'Les entrées partagées avec vous seulement portent la mention **Partagée avec vous**.',
      ],
      screenshot: {
        id: 'feed-community',
        alt: 'La page Fil public : le bouton Classement, les onglets Communauté, Abonnements, Mes entrées publiques et Enregistrées, le champ de recherche, et deux entrées de maya, la seconde marquée Partagée avec vous, chacune avec ses boutons j’aime, écoute, Enregistrer, Écrire à ce sujet et commentaires.',
        caption: 'L’onglet Communauté, avec une entrée partagée avec vous.',
      },
    },
    {
      heading: 'Sujets et recherche',
      paragraphs: [
        'Appuyez sur un tag sous une entrée pour ouvrir son sujet : les entrées publiques qui portent ce tag. **Suivre le sujet** les ajoute à votre onglet **Abonnements**, et **Afficher tous les sujets** le referme.',
        'Le champ de recherche trouve les entrées publiques par les mots de leur titre, de leur texte et de leurs tags, avec les opérateurs de recherche du journal comme `"phrase exacte"` et `-mot`.',
      ],
    },
    {
      heading: 'Nouvelles entrées pendant votre lecture',
      paragraphs: [
        'Quand un auteur que vous suivez publie pendant que le fil est ouvert, **Nouvelles entrées des auteurs que vous suivez** apparaît en haut. Rien ne bouge tant que vous n’appuyez pas sur **Afficher**, qui recharge le fil depuis le début.',
      ],
      screenshot: {
        id: 'feed-new-entries',
        alt: 'Le bandeau Nouvelles entrées des auteurs que vous suivez et son bouton Afficher, au-dessus de la première entrée du fil.',
        caption: 'Le bandeau ne dit jamais combien : appuyez sur Afficher quand vous êtes prêt.',
      },
    },
    {
      heading: 'Autour de chaque entrée',
      paragraphs: [
        'Le bouton du haut-parleur lit l’entrée à voix haute, ou continue avec les suivantes. **Écrire à ce sujet** ouvre la zone d’écriture sur une courte citation de l’entrée et le nom de son auteur, dans une entrée privée datée d’aujourd’hui.',
      ],
    },
    {
      heading: 'Rester hors du fil',
      paragraphs: [
        'Chaque compte partage dans le fil, mais vos entrées restent privées tant que vous n’en rendez pas une publique. Pour en sortir, ouvrez **Profil** et, sous **Entrées publiques**, désactivez **Partager dans le fil public**. Thoughty demande d’abord, puis rend chaque entrée publique privée.',
        'Vous pouvez toujours lire le fil, suivre, aimer et commenter, et partager des entrées avec des personnes choisies. Aucune de vos entrées ne peut être publique, et vous n’apparaissez ni dans le classement ni dans le karma. Le réactiver ne rend rien public à nouveau.',
      ],
    },
  ],
  tips: [
    'Une notification sur une entrée l’ouvre seule dans le fil, ses commentaires ouverts. **Afficher tout le fil** fait revenir le reste.',
  ],
  limits: [
    'Seules les entrées publiques et celles partagées avec vous apparaissent. Les entrées privées, archivées, modérées et supprimées jamais, et les humeurs ne sont jamais montrées.',
    'Le bandeau s’affiche dans les onglets **Communauté** et **Abonnements**, et pas pendant qu’un sujet ou une recherche est ouvert.',
    'Les mises à jour sans recharger demandent la connexion en direct de l’application. Sans elle, les nouvelles entrées sont proposées en quelques minutes.',
    'Le fil n’est pas là tant que votre serveur a mis le partage en pause.',
  ],
};

export default article;
