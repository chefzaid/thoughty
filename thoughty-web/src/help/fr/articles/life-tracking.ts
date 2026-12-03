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
      heading: 'Partir d’un modèle',
      steps: [
        'La première fois que vous ouvrez **Suivi de vie**, choisissez un modèle, comme Vie : l’essentiel, Travail : l’essentiel ou L’exemple complet, ou choisissez **Choisir les domaines moi-même** et cochez les domaines voulus.',
        'Appuyez sur **Suivant : choisir les indicateurs**.',
      ],
      screenshot: {
        id: 'life-tracking-start',
        alt: 'La première étape de la configuration du suivi de vie : sept modèles, de Vie : l’essentiel à L’exemple complet, chacun avec sa description, ses domaines et son nombre d’indicateurs, puis Choisir les domaines moi-même.',
        caption: 'Partez d’un modèle, ou des domaines que vous choisissez.',
      },
      paragraphs: [
        'L’exemple complet est la configuration entière d’une personne, avec huit domaines : Vie, Santé, Travail, Passions, Vie sociale, Entraînement, Finances et Patrimoine. Prenez-le en entier et allégez-le, ou ne prenez que ce qui correspond à votre vie.',
      ],
    },
    {
      heading: 'Choisir les indicateurs et commencer',
      steps: [
        'Décochez les indicateurs que vous ne voulez pas. Chacun dit ce qu’il est : une note ou un nombre, à quelle fréquence il est suivi et dans quel sens c’est mieux.',
        'Pour suivre quelque chose à vous, tapez son nom sous **Votre propre indicateur**, choisissez une note de 1 à 5 ou un nombre, mensuel ou annuel, et appuyez sur **Ajouter**.',
        'Appuyez sur **Commencer le suivi**.',
      ],
      screenshot: {
        id: 'life-tracking-pick-metrics',
        alt: 'Le domaine Vie dans la configuration : Bonheur et Général cochés, les autres notes de Perspectives laissées de côté, et Gratitude, un indicateur à soi, coché, avec un champ pour en ajouter un autre.',
        caption: 'Les indicateurs d’un modèle, avec un des vôtres.',
      },
      paragraphs: [
        'Un message dit ce qui a été ajouté. Appuyez sur **Annuler** pour le retirer : tout ce que le modèle a ajouté s’en va, sauf les indicateurs où vous avez saisi des valeurs depuis.',
        'Plus tard, appuyez sur **Ajouter depuis un modèle** en haut du suivi de vie pour en ajouter d’autres. Un modèle ne change jamais ce que vous avez : un domaine ou un indicateur du même nom reste tel quel, et seul ce qui manque est ajouté.',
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
    'Les modèles sont écrits dans la langue de l’application au moment où vous les ajoutez. Leurs indicateurs d’argent sont en € en français et en espagnol, et en $ en anglais : changez l’unité de l’indicateur si vous utilisez une autre devise.',
    'Vos valeurs suivent le floutage de confidentialité, et elles font partie du téléchargement de vos données.',
  ],
  limits: [
    'Vous pouvez avoir jusqu’à 50 domaines, et 20 sous-domaines et 100 indicateurs par domaine.',
    'Les notes et les nombres, mensuels ou annuels, viennent d’abord ; les autres types, les bilans et les graphiques viendront ensuite.',
  ],
};

export default article;
