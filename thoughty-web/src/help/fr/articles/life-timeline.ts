import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-timeline',
  category: 'stats-and-moods',
  title: 'Votre vie sur une frise : événements de vie, périodes et états',
  summary: 'Marquez des entrées comme événements de vie, donnez à vos périodes de vie un domaine et un état comme En couple, voyez-les avec vos éléments de carnet et vos scores sur une frise que vous zoomez de toute votre vie jusqu’à un mois, listez les réussites et les coups durs de chaque année, fixez vos espoirs et vos intentions pour une année et voyez comment elle s’est passée, et mesurez la part d’une période passée dans un état avec une formule.',
  route: '/life',
  related: ['life-tracking', 'life-eras', 'life-dashboards', 'quiet-mode'],
  sections: [
    {
      heading: 'Marquer une entrée comme événement de vie',
      steps: [
        'Dans le Journal, ouvrez le menu **Plus d\'actions** d’une entrée et choisissez **Marquer comme événement de vie**.',
        'Sous **Domaine**, choisissez le domaine auquel il appartient, ou **Aucun domaine**.',
        'Sous **Ce qu’il a pesé**, choisissez de **Très dur** à **Très heureux**, puis appuyez sur **Marquer**.',
      ],
      paragraphs: [
        'L’entrée reste telle quelle : son jour, son titre, ses mots et ses photos sont ceux de l’événement. Elle porte un badge **Événement de vie**, qui ouvre votre frise de vie. Choisissez **Modifier l’événement de vie** dans le même menu pour changer son domaine ou ce qu’il a pesé, ou **Retirer la marque**.',
      ],
      screenshot: {
        id: 'life-event-mark',
        alt: 'La fenêtre Marquer comme événement de vie d’une entrée, avec Relations choisi comme domaine et Très heureux choisi pour ce qu’il a pesé.',
        caption: 'Marquer une entrée comme événement de vie.',
      },
    },
    {
      heading: 'Parcourir votre frise de vie',
      steps: [
        'Ouvrez **Analyses** › **Suivi de vie** et appuyez sur **Frise de vie**.',
        'Elle s’ouvre sur toute votre vie. Appuyez sur une décennie ou une année sous la ligne, ou sur **Zoomer**, pour voir une décennie, une année, puis un mois jour par jour ; **Dézoomer**, **Avant** et **Après** permettent de se déplacer.',
        'Appuyez sur la marque d’un événement de vie pour ouvrir sa fiche, avec ses mots, ses photos et **Ouvrir l’entrée**. Sous **Domaine**, choisissez un domaine pour ne voir que ses périodes, événements, éléments et score.',
        'Appuyez sur **Afficher en liste** pour avoir la même chose en tableau, dans l’ordre des dates, avec les scores de la période.',
      ],
      paragraphs: [
        'Les périodes de vie sont des bandes, rayées quand elles nomment un état. La ligne est votre score de vie, ou celui du domaine, année par année ou mois par mois. Les marques sont les événements de vie, ▲ heureux et ▼ durs, doublées quand ils le sont très ; les traits sont les éléments de carnet faits ou en cours.',
      ],
      screenshot: {
        id: 'life-timeline-year',
        alt: 'La frise de vie d’une année : un poste et un couple en bandes, le score de vie en ligne, quatre événements de vie marqués heureux ou durs, et deux voyages.',
        caption: 'Une année sur la frise de vie.',
      },
    },
    {
      heading: 'Écrire une réussite ou un coup dur',
      steps: [
        'Dans le Journal, choisissez **Réussite** ou **Coup dur** sous **Modèle d\'entrée**.',
        'Sous **Événement de vie**, changez **Ce qu’il a pesé** ou choisissez son **Domaine** si vous le souhaitez, puis écrivez et enregistrez l’entrée.',
      ],
      paragraphs: [
        'L’entrée est marquée comme événement de vie dès qu’elle est enregistrée. Appuyez sur **Ne pas la marquer** pour l’enregistrer comme une entrée ordinaire. Une capsule temporelle n’est jamais marquée tant qu’elle est scellée.',
      ],
    },
    {
      heading: 'Voir les réussites et les coups durs de chaque année',
      paragraphs: [
        'Sous la frise, **Réussites et coups durs** liste les événements de vie de l’année qui se sont bien passés et ceux qui ont été durs, avec leur domaine ; choisissez une autre **Année** quand la frise montre une décennie ou plus.',
        'La page de chaque domaine liste les siens sous **Événements de vie**.',
      ],
    },
    {
      heading: 'Fixer vos espoirs et vos intentions pour une année',
      steps: [
        'Ouvrez **Analyses** › **Suivi de vie** et appuyez sur **Perspectives de l’année**.',
        'Pour **La vie dans son ensemble** et chaque domaine, choisissez un **Score espéré** sur 10 et écrivez vos **Intentions**, puis appuyez sur **Enregistrer les perspectives**.',
        'Appuyez sur **Année précédente**, **Année suivante** ou **Cette année** pour voir une autre année.',
      ],
      paragraphs: [
        'En cours d’année, un tableau montre chaque espoir à côté du score de l’année jusqu’ici, et une fois l’année finie, à côté du score obtenu. Un score à moins d’un demi-point de l’espoir l’atteint. En dessous figurent les réussites et les coups durs de l’année.',
        'Laissez un espoir et les intentions vides, puis enregistrez, pour retirer ces perspectives.',
      ],
    },
    {
      heading: 'Donner un domaine et un état à une période de vie',
      steps: [
        'Ouvrez **Profil** › **Périodes de vie** et ajoutez ou modifiez une période.',
        'Sous **Domaine du Suivi de vie**, choisissez le domaine, puis tapez son **État**, comme En couple, En poste ou Blessé.',
        'Appuyez sur **Ajouter la période** ou **Enregistrer les modifications**.',
      ],
      paragraphs: [
        'Les graphiques du domaine, sur sa page et sur vos tableaux de bord, affichent ses états et vos périodes sans domaine (comme Université) en bandes et ses événements de vie en marques, aussi dits dans la description de chaque graphique et sous son tableau. Un état tapé une fois est proposé de nouveau pour la période suivante.',
        'Dans une formule, `share("En couple")` est la part de chaque période passée dans cet état, de 0 à 1, d’après toutes les périodes qui le nomment. `round(share("En couple") * 12, 1)` dans une formule annuelle donne les mois passés ensemble chaque année ; la période en cours compte jusqu’à aujourd’hui.',
      ],
    },
    {
      heading: 'Marquer un moment dans la case d’une métrique',
      paragraphs: [
        'Quand un événement de vie serait trop large, tapez `|` après une valeur dans la grille d’un domaine, avec quelques mots si vous voulez : `2 | rupture` dans un mois de Vie amoureuse. Le repère est enregistré avec la valeur et s’affiche dans la case tel que vous l’avez tapé.',
        'Le graphique de la métrique trace chaque repère en pointillés au milieu de sa période, aussi dit dans la description du graphique et sous son tableau. Tapez la valeur seule pour retirer le repère. Un repère accompagne toujours une valeur ou s.o., et tient en 100 caractères.',
      ],
    },
  ],
  tips: [
    'Chaque marque de la frise est un bouton, et chaque date sous la ligne zoome : la frise s’utilise entièrement au clavier.',
    'Marquez une rupture, un déménagement ou un nouveau poste : ils apparaissent sur les graphiques du domaine là où ses scores ont changé.',
  ],
  limits: [
    'Vous pouvez marquer 2 000 entrées comme événements de vie. Les capsules temporelles scellées ne peuvent pas être marquées, et les entrées verrouillées n’apparaissent que déverrouillées.',
    'Aujourd’hui est votre jour dans votre fuseau horaire (**Profil** › **Heure et calendrier**).',
    'Le mode calme ne dit pas combien de choses la frise affiche. Flouter le texte cache les mots et les photos des événements, les noms des périodes, les éléments et les scores.',
  ],
};

export default article;
