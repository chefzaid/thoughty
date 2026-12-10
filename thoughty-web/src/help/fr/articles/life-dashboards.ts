import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-dashboards',
  category: 'stats-and-moods',
  title: 'Voir votre vie d’un coup d’œil : tableaux de bord et scores des domaines',
  summary: 'Donnez un score à chaque domaine de votre vie et à votre vie dans son ensemble mois par mois, comparez deux périodes sur la roue de la vie, rassemblez graphiques, scores, objectifs, habitudes, l’écriture et les humeurs de votre journal sur des tableaux de bord, trouvez ce qui évolue ensemble dans vos indicateurs et votre journal, et lisez la médiane, les trimestres, la moyenne mobile et les records d’un indicateur.',
  route: '/life',
  related: ['life-tracking', 'life-goals', 'stats-overview', 'quiet-mode'],
  sections: [
    {
      heading: 'Voir les scores des domaines et votre score de vie',
      steps: [
        'Ouvrez **Analyses** › **Suivi de vie**, appuyez sur **Tableaux de bord**, puis sur **Scores des domaines**.',
        'Sous **Périodes**, choisissez **Mois**, **Trimestres** ou **Années** ; pour les mois, choisissez l’**Année**.',
        'Sous **Graphique**, choisissez **Lignes**, **Barres** ou **Carte de chaleur**. **Afficher en tableau** donne les mêmes scores en chiffres.',
      ],
      paragraphs: [
        'Chaque valeur est placée sur l’échelle de son indicateur, de 0 à son pire bout à 10 à son meilleur, dans le sens que l’indicateur dit meilleur. Le score d’un domaine est la moyenne des scores de ses indicateurs sur la période, et votre score de vie la moyenne des scores des domaines.',
        'Seuls les indicateurs sur une échelle où un sens est meilleur ont un score : notes, oui ou non, fréquences, tendances, et nombres ou durées avec une valeur minimale et maximale. Un mois compte les indicateurs suivis chaque jour, semaine ou mois ; une année compte tous les indicateurs, annuels compris.',
      ],
    },
    {
      heading: 'Choisir combien compte chaque domaine et indicateur',
      steps: [
        'Dans **Suivi de vie**, appuyez sur **Modifier** sur un domaine et choisissez son **Poids dans le score de vie**.',
        'Dans un domaine, appuyez sur **Modifier** sur un indicateur et choisissez son **Poids dans le score du domaine**.',
        'Appuyez sur **Enregistrer**.',
      ],
      paragraphs: [
        'Chaque domaine et indicateur compte une fois tant que vous ne dites pas autre chose. Choisissez jusqu’à 10 fois plus, ou **Non compté** pour le laisser hors des scores ; ses valeurs restent où elles sont.',
      ],
    },
    {
      heading: 'Comparer des périodes sur la roue de la vie',
      steps: [
        'Dans **Scores des domaines**, sous **Roue de la vie**, choisissez les **Périodes** et la **Période** à montrer.',
        'Sous **Comparer avec**, choisissez une autre période, comme l’an dernier, ou **Rien**.',
      ],
      paragraphs: [
        'Chaque rayon est un domaine, de 0 au centre à 10 sur le bord. La période comparée est en pointillés. **Afficher en tableau** liste les scores de chaque domaine et de combien chacun a changé.',
      ],
      screenshot: {
        id: 'life-scores-wheel',
        alt: 'La roue de la vie avec quatre domaines : les scores de cette année en trait plein et ceux de l’an dernier en pointillés, Travail et Santé plus hauts que l’an dernier.',
        caption: 'Cette année sur la roue de la vie, comparée à l’an dernier.',
      },
    },
    {
      heading: 'Trouver ce qui évolue ensemble',
      steps: [
        'Ouvrez **Analyses** › **Suivi de vie** et appuyez sur **Corrélations**.',
        'Sous **Périodes**, choisissez **Mois**, **Trimestres** ou **Années**.',
        'Lisez les liens les plus forts, puis appuyez sur **Nuage de points** à côté de l’un d’eux pour voir chaque période en un point.',
        'Sous **Comparer**, choisissez un domaine pour voir ses indicateurs entre eux et face à votre humeur et aux jours où vous avez écrit, ou **Votre journal** pour votre humeur, votre écriture et vos tags les plus utilisés. Appuyez sur un nombre pour son nuage de points ; **Afficher en tableau** donne les mêmes périodes en chiffres.',
        'Sous **Comparé avec**, choisissez **La période suivante** ou **Deux périodes plus tard** pour voir ce qui a tendance à venir avant quoi ; la matrice lit alors chaque ligne face à chaque colonne plus tard.',
        'Sous **Saisons de**, choisissez ce que vous voulez pour voir sa moyenne par mois ou par trimestre de l’année, sur toutes les années.',
      ],
      paragraphs: [
        'Une corrélation va de -1, quand l’un est haut pendant que l’autre est bas, à 1, quand ils sont hauts ensemble. Elle se lit sur les périodes où les deux ont une valeur, à partir de six, et un lien apparaît dès 0,3 dans un sens ou dans l’autre. Elle dit que deux choses ont monté et baissé ensemble, jamais que l’une a causé l’autre.',
        'En haut, **À retenir** dit ce qui ressort : une dernière valeur loin de l’habitude, quelque chose qui monte ou baisse trois périodes de suite (**À surveiller** quand cela empire, **Bonne nouvelle** quand cela s’améliore, selon le sens où chaque indicateur est meilleur), et ce que les liens les plus forts veulent dire en chiffres, comme votre bonheur les mois avec plus de sorties face aux autres.',
        'Chaque indicateur chiffré compte, ses jours ou ses semaines moyennés dans chaque mois. Votre humeur est la moyenne des humeurs notées ; les jours d’écriture et les mots comptent depuis votre première entrée, zéro dans une période sans aucune. Rien n’est envoyé : la page les calcule à partir de ce qu’elle affiche déjà, sans IA.',
      ],
    },
    {
      heading: 'Créer un tableau de bord',
      steps: [
        'Dans **Tableaux de bord**, appuyez sur **Commencer par une vue d’ensemble** pour vos scores, la roue de la vie, vos objectifs, vos habitudes, l’écriture et les humeurs de votre journal, ou sur **Partir d’un tableau vide** et donnez-lui un nom.',
        'Appuyez sur **Organiser**, puis sur **Ajouter un widget**.',
        'Sous **Ce qu’il montre**, choisissez le graphique ou la dernière valeur d’un indicateur (votre patrimoine net, par exemple), les scores, la roue, les derniers éléments d’un carnet, vos objectifs, vos habitudes, vos derniers événements de vie, votre activité d’écriture ou vos humeurs, ou les tags les plus utilisés de votre journal ces douze derniers mois. Choisissez l’**Indicateur** ou le **Carnet**, le **Graphique** et les **Périodes** quand il les demande.',
        'Appuyez sur **Ajouter un widget**, puis sur **Terminer**.',
      ],
      paragraphs: [
        'Ajoutez plusieurs tableaux de bord (une vue d’ensemble, Santé, Argent) avec **Ajouter un tableau de bord** ; ils s’affichent en onglets. Pendant l’organisation, faites glisser un widget à sa place, ou déplacez-le avec les flèches sur sa poignée ; **Renommer** et **Supprimer ce tableau de bord** sont là aussi.',
      ],
      screenshot: {
        id: 'life-dashboard-overview',
        alt: 'Un tableau de bord avec les scores de vie et des domaines mois par mois et la roue de la vie, un patrimoine net avec son évolution sur un an, et les derniers livres lus.',
        caption: 'Un tableau de bord de scores, un patrimoine net et un carnet.',
      },
    },
    {
      heading: 'Lire les statistiques d’un indicateur',
      steps: [
        'Ouvrez un domaine. Sous **Scores de**, choisissez un indicateur.',
        'À côté de sa moyenne se trouvent sa **Médiane**, son **Écart type** et son **Dernier record** : où se place son dernier mois, trimestre ou année parmi tous.',
        'Sous **Moyenne mobile**, choisissez sur combien de périodes faire la moyenne pour une ligne plus lisse sur son graphique. Ses scores trimestre par trimestre sont sous ceux de l’année.',
      ],
      paragraphs: [
        'Vos indicateurs dont la dernière période compte parmi leurs trois meilleures s’affichent aussi dans **Statistiques**, sous **Records de vie**, à côté des records personnels du journal.',
      ],
    },
  ],
  tips: [
    'Sous chaque graphique, **Partager en image** le dessine en image, dans les **Couleurs** choisies, à télécharger, copier ou partager ; elle reste sur votre appareil jusque-là.',
    'Les scores suivent chaque valeur dès que vous l’enregistrez, formules comprises.',
    'Une carte de chaleur écrit chaque score dans sa case, elle se lit donc aussi sans couleur.',
  ],
  limits: [
    'Vous pouvez garder 10 tableaux de bord de 20 widgets chacun. Un widget part avec l’indicateur ou le carnet qu’il montre.',
    'Les semaines commencent à votre premier jour de la semaine, et le mois en cours est votre mois dans votre fuseau horaire (**Profil** › **Heure et calendrier**).',
    'Le mode calme laisse de côté votre activité d’écriture, les séries, les chiffres des objectifs et les records. Le floutage masque chaque score et chaque valeur.',
  ],
};

export default article;
