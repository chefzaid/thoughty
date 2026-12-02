import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'diaries',
  category: 'diaries-and-tags',
  title: 'Tenir des journaux séparés',
  summary: 'Créez un journal pour chaque partie de votre vie, chacun avec son nom, son emoji, sa couleur et ses réglages.',
  route: '/diaries',
  related: ['move-to-diary', 'tags', 'first-entry', 'writing-goals', 'diary-ai-choice', 'pin-lock', 'writing-reminder-email', 'shared-diaries'],
  sections: [
    {
      heading: 'Créer un journal',
      steps: [
        'Ouvrez **Données** › **Gérer les journaux**, ou appuyez sur **Gérer les journaux** (l’engrenage) au bout des onglets des journaux.',
        'Sous **Nouveau journal**, choisissez un emoji et tapez un **Nom du journal**.',
        'Choisissez une **Couleur**, et si les nouvelles entrées sont **Privé** ou **Public** par défaut.',
        'Si vous voulez, réglez un **Objectif d’écriture**, un **Modèle par défaut** et le choix **IA**.',
        'Appuyez sur **Créer un journal**.',
      ],
      screenshot: {
        id: 'diaries-page',
        alt: 'La page Gérer les journaux avec le formulaire Nouveau journal en haut et la liste de trois journaux en dessous, Personnel marqué comme journal par défaut.',
        caption: 'Gérer les journaux : le formulaire d’un nouveau journal, puis vos journaux.',
      },
    },
    {
      heading: 'Passer d’un journal à l’autre',
      paragraphs: [
        'Les onglets au-dessus de l’éditeur montrent un journal à la fois, ou **Tous les journaux**. Le journal choisi décide où va une nouvelle entrée et ce que montrent le journal, les statistiques, les livres et les exports.',
        'Avec **Tous les journaux**, une nouvelle entrée va dans votre journal par défaut.',
      ],
    },
    {
      heading: 'Modifier, réordonner ou supprimer un journal',
      steps: [
        '**Modifier** (le crayon) change son nom, son emoji, sa couleur et ses réglages.',
        '**Définir par défaut** (l’étoile) en fait votre journal par défaut.',
        'Faites glisser un journal par sa poignée pour changer l’ordre des onglets.',
        '**Supprimer** (la corbeille) demande ce que deviennent ses entrées : les déplacer vers votre journal par défaut, ou les envoyer à la corbeille. Les entrées affichées aussi dans d’autres journaux peuvent y rester. Voir Montrer une entrée dans plusieurs journaux.',
      ],
    },
  ],
  tips: [
    'Un **Modèle par défaut** fait partir chaque nouvelle entrée du journal d’un modèle, quand l’éditeur est vide.',
    'Le choix **IA** peut tenir un journal à l’écart de toute fonction d’IA : **Activée**, **Désactivée**, **Demander à chaque fois** ou **Mon propre modèle uniquement**.',
    'Pour écrire un journal avec d’autres auteurs, appuyez sur **Partager** : voir Écrire un journal à plusieurs.',
  ],
  limits: [
    'Deux journaux ne peuvent pas porter le même nom, majuscules ou non.',
    'Votre journal par défaut ne peut pas être supprimé. Choisissez d’abord un autre journal par défaut.',
  ],
};

export default article;
