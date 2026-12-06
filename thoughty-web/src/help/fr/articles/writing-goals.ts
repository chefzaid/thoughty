import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-goals',
  category: 'stats-and-moods',
  title: 'Fixer un objectif d’écriture',
  summary: 'Donnez à un journal un objectif d’entrées par semaine ou de mots par jour, et suivez vos progrès et vos séries dans les statistiques.',
  route: '/diaries',
  related: ['stats-overview', 'diaries', 'quiet-mode'],
  sections: [
    {
      heading: 'Fixer l’objectif',
      steps: [
        'Ouvrez **Données** › **Gérer les journaux**, et appuyez sur **Modifier** pour un journal (ou fixez-le en le créant).',
        'Sous **Objectif d’écriture**, choisissez **Entrées par semaine** ou **Mots par jour**.',
        'Tapez le nombre à côté : de 1 à 50 entrées par semaine, ou de 10 à 10 000 mots par jour.',
        'Appuyez sur **Enregistrer**. La liste des journaux indique maintenant son objectif.',
      ],
    },
    {
      heading: 'Le suivre',
      paragraphs: [
        'Ouvrez **Analyses** › **Statistiques** sur ce journal. **Objectif d’écriture** montre les progrès de la semaine ou du jour, si l’objectif est atteint, votre série actuelle de semaines ou de jours qui l’ont atteint, et votre record.',
        'Sur la carte d’activité, une coche sous une semaine marque un objectif hebdomadaire atteint, et un anneau un jour qui a atteint un objectif quotidien.',
      ],
      screenshot: {
        id: 'stats-writing-goal',
        alt: 'La carte Objectif d’écriture : 3 entrées par semaine, une barre de progression pleine, 3 sur 3 entrées cette semaine, Objectif atteint cette semaine, et la série actuelle et le record.',
        caption: 'Un objectif hebdomadaire, atteint cette semaine.',
      },
    },
  ],
  tips: [
    'Avec **Tous les journaux**, les statistiques montrent l’objectif et les progrès de chaque journal côte à côte.',
    'Choisissez **Aucun objectif** pour le retirer.',
  ],
  limits: [
    'Un journal a au plus un objectif. Les semaines commencent votre premier jour de la semaine (le lundi sauf si vous ou votre appareil en décidez autrement, dans **Profil** › **Heure et calendrier**).',
    'Une semaine ou un jour encore en cours ne casse pas votre série.',
    'Le mode calme masque l’objectif et ses progrès.',
  ],
};

export default article;
