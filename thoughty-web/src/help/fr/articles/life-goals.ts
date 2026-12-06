import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-goals',
  category: 'stats-and-moods',
  title: 'Fixer des objectifs et tenir des habitudes dans le Suivi de vie',
  summary: 'Donnez une cible à un indicateur, fixez des objectifs sur n’importe quel indicateur ou carnet, comme un bonheur moyen de 4 cette année ou 20 livres, cochez vos habitudes quotidiennes ou hebdomadaires, et comparez votre semaine type avec ce qui s’est passé.',
  route: '/life',
  related: ['life-tracking', 'writing-goals', 'quiet-mode'],
  sections: [
    {
      heading: 'Donner une cible à un indicateur',
      steps: [
        'Ouvrez **Analyses** › **Suivi de vie**, puis un domaine, et appuyez sur **Modifier** sur un indicateur.',
        'Sous **Objectifs et habitudes**, saisissez sa **Cible** : au moins cette valeur quand plus haut est mieux, au plus cette valeur quand plus bas est mieux.',
        'Appuyez sur **Enregistrer**. Les scores de l’indicateur disent alors combien de ses périodes ont atteint la cible.',
      ],
      paragraphs: [
        'La cible d’une note est l’une de ses valeurs. Les oui ou non, les choix, les textes et les indicateurs où aucun sens n’est meilleur n’ont pas de cible.',
      ],
    },
    {
      heading: 'Fixer un objectif',
      steps: [
        'Dans **Suivi de vie**, appuyez sur **Objectifs et habitudes**, puis sur **Fixer un objectif**.',
        'Sous **Ce qu’il mesure**, choisissez un indicateur ou un carnet de n’importe quel domaine.',
        'Choisissez la **Mesure** : la **Moyenne** ou le **Total** des valeurs d’un indicateur, les **Périodes atteignant sa cible** (ou **Périodes avec oui**), ou les **Éléments faits** d’un carnet, ou le total ou la moyenne de l’un de ses champs nombre.',
        'Choisissez le **But**, **Au moins** ou **Au plus**, saisissez la **Cible**, et choisissez la période sous **Sur** : **Chaque semaine**, **Chaque mois**, **Chaque trimestre**, **Chaque année** ou **Entre deux jours**.',
        'Appuyez sur **Fixer un objectif**.',
      ],
      paragraphs: [
        'Chaque objectif montre où il en est. Quand il est en retard, il dit doucement combien à ce stade le garderait en bonne voie ; une limite dépassée attend la période suivante. Rien n’est perdu quand un objectif n’est pas atteint.',
        'Un livre compte une fois fait, à son dernier jour ou, sans dernier jour, à son jour.',
      ],
      screenshot: {
        id: 'life-goals-progress',
        alt: 'Deux objectifs : un bonheur moyen d’au moins 4 cette année, en bonne voie à 4,25, et Lire plus, 6 livres sur 20 cette année, avec un mot disant qu’environ 7 à ce stade le garderait en bonne voie.',
        caption: 'Des objectifs avec leur progression et un mot sur le rythme.',
      },
    },
    {
      heading: 'Cocher vos habitudes',
      steps: [
        'Faites d’un indicateur oui ou non quotidien ou hebdomadaire une habitude : cochez **Une habitude** dans ses réglages.',
        'Dans **Objectifs et habitudes**, appuyez sur **Fait aujourd’hui** (ou **Fait cette semaine**) quand c’est fait. Appuyez de nouveau pour retirer la coche.',
      ],
      paragraphs: [
        'Chaque habitude montre ses sept derniers jours ou semaines et, tant qu’elle dure, combien d’affilée vous en avez cochés. Aujourd’hui reste ouvert jusqu’à sa fin, et un jour sans objet est passé. Une série terminée n’est jamais comptée.',
      ],
    },
    {
      heading: 'Prévoir votre semaine type',
      steps: [
        'Dans les réglages d’un indicateur, cochez les jours sous **Prévu dans votre semaine type le** : un oui ou non quotidien ces jours-là, ou un nombre de jours compté chaque semaine, mois ou année, comme les jours de musculation le lundi, le mercredi et le vendredi.',
        'Ouvrez **Objectifs et habitudes**. **Programme de la semaine** liste ce que prévoit chaque jour de votre semaine, les jours de cette semaine à côté de ce qui s’est passé, et les derniers mois de chaque nombre de jours, prévu à côté de fait.',
      ],
      screenshot: {
        id: 'life-goals-habits',
        alt: 'Une habitude Étirements cochée aujourd’hui, 5 jours d’affilée, ses sept derniers jours marqués, et le programme de la semaine : musculation le lundi, le mercredi et le vendredi et course le mardi et le samedi.',
        caption: 'Une habitude avec sa série, et le programme de la semaine.',
      },
    },
  ],
  tips: [
    'Vos objectifs s’affichent aussi dans **Statistiques**, sous **Objectifs de vie**, à côté de l’objectif d’écriture.',
    'Les modèles L’exemple complet et Entraînement : l’essentiel prévoient un programme d’entraînement : la musculation le lundi, le mercredi et le vendredi, et le cardio le mardi et le jeudi.',
  ],
  limits: [
    'Vous pouvez garder 50 objectifs. Un objectif part avec l’indicateur, le carnet ou le champ qu’il mesure.',
    'Les semaines commencent à votre premier jour de la semaine, et aujourd’hui est votre jour dans votre fuseau horaire (**Profil** › **Heure et calendrier**).',
    'Le mode calme masque les chiffres de progression et les séries, et garde les objectifs, leurs mots et les coches.',
  ],
};

export default article;
