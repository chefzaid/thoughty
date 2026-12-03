import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Suivre les domaines de votre vie',
  summary: 'Suivez les domaines de votre vie, comme Santé, Travail ou Amis, avec vos propres notes et chiffres chaque mois ou chaque année.',
  route: '/life',
  related: ['life-eras', 'stats-overview', 'quiet-mode', 'download-your-data'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** et allez à **Apparence**.',
        'Activez **Suivi de vie**, puis appuyez sur **Enregistrer**.',
        'Ouvrez **Analyses** › **Suivi de vie**.',
      ],
      paragraphs: [
        'Le désactiver le masque de nouveau et garde tout ce que vous avez saisi.',
      ],
    },
    {
      heading: 'Ajouter vos domaines',
      steps: [
        'Appuyez sur **Ajouter un domaine**, tapez un **Nom** et, si vous le souhaitez, un **Emoji**, une **Couleur d’accent** et une **Description**.',
        'Appuyez sur **Ajouter le domaine**.',
        'Déplacez un domaine en le faisant glisser, ou avec les flèches haut et bas sur sa poignée.',
      ],
      screenshot: {
        id: 'life-tracking-areas',
        alt: 'La page Suivi de vie avec trois domaines, Santé, Travail et Amis, chacun avec son emoji, sa description, son nombre d’indicateurs et ses boutons modifier, archiver et supprimer.',
        caption: 'Vos domaines, dans votre ordre.',
      },
      paragraphs: [
        'Archivez un domaine pour le ranger avec ses indicateurs et ses valeurs, ou supprimez-le pour les effacer définitivement. Les **Sous-domaines** regroupent les indicateurs d’un domaine, comme Rencontres, Amis et Famille.',
      ],
    },
    {
      heading: 'Choisir ce que vous suivez',
      steps: [
        'Ouvrez un domaine et appuyez sur **Ajouter un indicateur**.',
        'Choisissez une **Note**, sur une échelle de 1 à 5 sauf si vous en choisissez une autre, avec un libellé par note si vous le souhaitez, ou un **Nombre**, avec une **Unité** et des valeurs minimale et maximale facultatives.',
        'Choisissez s’il est **Mensuel** ou **Annuel**, dans quel sens c’est mieux, et écrivez une **Aide (facultative)** qui dit ce que veut dire chaque note.',
        'Appuyez sur **Ajouter l’indicateur**.',
      ],
      paragraphs: [
        'Dès qu’un indicateur a des valeurs, son type et sa fréquence ne changent plus. Archivez un indicateur que vous ne suivez plus : ses valeurs sont conservées.',
      ],
    },
    {
      heading: 'Remplir la grille',
      paragraphs: [
        'Chaque indicateur mensuel a une grille avec une ligne par année et une colonne par mois ; les indicateurs annuels partagent une ligne d’années. Tapez une valeur puis passez à la suivante pour l’enregistrer.',
        'Laissez une case vide quand il n’y a pas de donnée : ce n’est pas zéro. Tapez `s.o.` (ou `n/a`) quand la période ne s’applique pas, comme un indicateur de travail un mois sans emploi.',
        'Passez d’une case à l’autre avec les flèches. Entrée enregistre et descend, Échap remet ce qui était enregistré. Une valeur qui ne convient pas reste dans sa case, signalée, avec la raison sous la grille.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'La grille de l’indicateur Bonheur, avec une ligne par année de 2024 à 2026 et une colonne par mois, des cases avec des notes de 1 à 5, une avec s.o., et les libellés de l’échelle en dessous.',
        caption: 'Une note mensuelle : les cases vides n’ont pas de donnée.',
      },
    },
  ],
  tips: [
    'Vos valeurs suivent le floutage de confidentialité, et elles font partie du téléchargement de vos données.',
  ],
  limits: [
    'Vous pouvez avoir jusqu’à 50 domaines, et 20 sous-domaines et 100 indicateurs par domaine.',
    'Les notes et les nombres, mensuels ou annuels, viennent d’abord ; les autres types, les bilans et les graphiques viendront ensuite.',
  ],
};

export default article;
