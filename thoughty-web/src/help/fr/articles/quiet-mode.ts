import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'quiet-mode',
  category: 'stats-and-moods',
  title: 'Votre série d’écriture, et le mode calme',
  summary: 'La carte qui compte vos jours d’affilée, et comment masquer tous les nombres qui mesurent combien vous écrivez.',
  route: '/profile',
  related: ['stats-overview', 'writing-goals', 'records-and-habits', 'the-bell'],
  sections: [
    {
      heading: 'La carte de série d’écriture',
      paragraphs: [
        'Au-dessus de l’éditeur, une petite carte compte les jours d’affilée où vous avez écrit au moins une entrée, à partir de deux jours. Un aujourd’hui pas encore écrit ne casse pas la série.',
        'Après trois jours ou plus sans entrée, elle propose plutôt de **Reprendre là où vous en étiez**, avec votre dernière entrée : **Écrire maintenant** vous place dans l’éditeur, **La relire** ouvre cette entrée.',
      ],
      steps: [
        'Appuyez sur **Masquer jusqu\'à demain** (le ×) pour la ranger pour la journée.',
        'Pour la désactiver, ouvrez **Profil** › **Apparence**, désactivez **Carte de série d\'écriture** et appuyez sur **Enregistrer**.',
      ],
    },
    {
      heading: 'Le mode calme',
      paragraphs: [
        'Pour les jours où les nombres pèsent, le mode calme masque les nombres qui mesurent combien vous écrivez, et garde tout le reste.',
      ],
      steps: [
        'Ouvrez **Profil** › **Apparence**.',
        'Activez **Mode calme**.',
        'Appuyez sur **Enregistrer**. Le réglage vous suit sur tous vos appareils.',
      ],
    },
    {
      heading: 'Ce que le mode calme masque',
      paragraphs: [
        'Les jours d’affilée, le nombre de mots et le temps de lecture, le compteur de mots et l’objectif du mode concentration, les réussites, les objectifs d’écriture, le résumé et la carte d’activité des statistiques, le nombre d’entrées par an et par mois, et les nombres à côté de vos tags, ressentis, records et mots.',
        'Vos entrées, l’humeur moyenne et l’humeur au fil du temps, les heures où vous écrivez, vos heures la plus matinale et la plus tardive, et les lectures par l’IA restent.',
      ],
    },
  ],
  tips: [
    'Avec le mode calme, le bilan mensuel et le bilan de l’année par e-mail racontent votre mois ou votre année avec des mots plutôt qu’avec des nombres.',
  ],
  limits: [
    'Le mode calme change ce que vous voyez, pas ce qui est enregistré : désactivez-le et tous les nombres reviennent.',
  ],
};

export default article;
