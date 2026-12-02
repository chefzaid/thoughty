import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-readings',
  category: 'ai',
  title: 'Les lectures de l’IA dans vos statistiques',
  summary: 'Ce que disent Ton et humeur, Sujets abordés et Tendances d’écriture, ce qu’elles envoient, et les Connexions qui se passent d’IA.',
  route: '/stats',
  related: ['stats-overview', 'moods', 'ai-overview', 'diary-ai-choice', 'records-and-habits'],
  sections: [
    {
      heading: 'Ton et humeur, et sujets',
      paragraphs: [
        'En bas de **Analyses** › **Statistiques**, deux lectures viennent d’elles-mêmes chaque fois que la page s’ouvre tant que l’IA est disponible, pour le journal choisi en haut ou pour **Tous les journaux**.',
        'Elles lisent les 40 entrées les plus récentes du journal affiché. L’humeur ici est la lecture de vos mots par l’IA, à part des humeurs que vous notez vous-même (**Humeurs notées**, qui se passe d’IA).',
      ],
      steps: [
        '**Ton et humeur** : l’**Humeur dominante** et le **Ton dominant** de vos entrées récentes, une phrase qui les résume, la **Répartition des humeurs** et la **Répartition des tons** derrière, et le nombre d’entrées lues.',
        '**Sujets abordés** : les sujets qui reviennent dans vos entrées récentes, regroupés, avec le nombre d’entrées lues.',
      ],
      screenshot: {
        id: 'stats-ai-readings',
        alt: 'La carte Ton et humeur avec Serein comme humeur dominante et Réfléchi comme ton dominant, une phrase qui les résume et leur répartition en barres, au-dessus de la carte Sujets abordés qui liste Le Jardin, Balades, Projets De Voyage et Travail, chacun avec son nombre parmi les 5 entrées analysées.',
        caption: 'Ce que l’IA a lu dans vos 40 entrées les plus récentes.',
      },
    },
    {
      heading: 'Tendances d’écriture',
      steps: [
        'Sous **Tendances d\'écriture**, choisissez une période avec **Du** et **Au**.',
        'Appuyez sur **Analyser**. Un court résumé revient avec quelques tendances, chacune avec un score et ce sur quoi elle repose, et le nombre d’entrées et de mots comptés.',
      ],
      paragraphs: [
        'Celle-ci n’envoie jamais vos entrées : Thoughty compte les mots et les sujets sur le serveur, et l’IA ne reçoit que ces chiffres.',
      ],
    },
    {
      heading: 'Connexions, sans IA',
      paragraphs: [
        '**Connexions** montre les **Entrées liées** et le **Réseau de tags** : les entrées et les tags que l’on trouve le plus souvent ensemble, d’après les tags qu’ils partagent. C’est Thoughty qui le calcule, et cela marche avec l’IA désactivée.',
      ],
    },
  ],
  tips: [
    'Choisissez un journal en haut des statistiques pour ne lire que cette partie de votre vie.',
  ],
  limits: [
    'Les lectures ne sont pas cliniques : elles reflètent des habitudes d’écriture, pas qui vous êtes, et ne posent aucun diagnostic.',
    'Les journaux dont l’**IA** est **Désactivée**, **Demander à chaque fois** ou **Mon propre modèle uniquement** sont laissés de côté, et les lectures le disent. Les entrées verrouillées et les capsules temporelles scellées ne sont jamais lues.',
    'Les lectures ne s’affichent pas quand l’IA est désactivée sur votre serveur ou pour votre compte. Avec le mode calme, elles restent.',
  ],
};

export default article;
