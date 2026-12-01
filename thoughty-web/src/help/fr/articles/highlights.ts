import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'highlights',
  category: 'highlights-and-memories',
  title: 'Ce que montrent les moments forts',
  summary: 'Un seul endroit pour ce qui mérite d’être relu aujourd’hui : capsules ouvertes, anniversaires, rappels, votre semaine et anciennes entrées.',
  route: '/journal',
  related: ['on-this-day', 'time-capsules', 'reread-reminders', 'read-like-a-book'],
  sections: [
    {
      heading: 'Ouvrir les moments forts',
      steps: [
        'Dans **Écriture** › **Journal**, appuyez sur **Moments forts** dans les outils du journal.',
        'Cliquez sur une entrée pour l’ouvrir dans votre journal.',
        'Appuyez sur **Fermer** ou `Échap` pour revenir.',
      ],
      screenshot: {
        id: 'highlights-dialog',
        alt: 'La fenêtre Moments forts avec une capsule temporelle ouverte, écrite il y a un an, puis l’anniversaire de Sam avec la dernière entrée sur Sam, puis une entrée sous Vous avez demandé à relire ceci avec son bouton Relecture terminée.',
        caption: 'Les moments forts d’un jour bien rempli : une capsule tout juste ouverte, un anniversaire et une entrée à relire.',
      },
    },
    {
      heading: 'Ce qu’on y trouve, dans l’ordre',
      steps: [
        '**Capsules temporelles ouvertes** : vos capsules ouvertes ces sept derniers jours.',
        '**Anniversaires du jour** : les personnes dont c’est le jour, avec la dernière entrée sur elles.',
        '**Prendre des nouvelles** : les personnes avec qui vous vouliez garder le contact. **J’ai pris contact aujourd’hui** les retire de la liste.',
        '**Vous avez demandé à relire ceci** : les entrées dont le jour de relecture est arrivé. **Relecture terminée** en retire une.',
        '**Votre semaine** : **Faire le bilan de ma semaine** demande à l’IA les thèmes de vos sept derniers jours et une question pour la semaine qui vient.',
        '**Pensée aléatoire** : une entrée choisie pour vous. **Aléatoire** en tire une autre.',
        '**Ce jour-là** : ce que vous avez écrit ce jour-là les années passées.',
      ],
    },
  ],
  tips: [
    'Les moments forts suivent le journal où vous êtes. Choisissez **Tous les journaux** pour tout voir.',
    'La **Pensée aléatoire** et **Ce jour-là** comptent les entrées des journaux partagés avec vous, chacune avec son auteur ; en cliquer une l’ouvre dans son journal partagé.',
    'Les anniversaires et les rappels pour prendre des nouvelles viennent de **Social** › **Personnes**, où vous les réglez pour chaque personne.',
  ],
  limits: [
    'Chaque partie n’apparaît que si elle a quelque chose à montrer. Les capsules temporelles scellées n’apparaissent jamais.',
    '**Votre semaine** utilise l’IA : elle n’apparaît que si l’IA est activée.',
    'Les jours suivent votre propre horloge : la date est juste où que vous soyez.',
  ],
};

export default article;
