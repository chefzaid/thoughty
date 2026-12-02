import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'select-entries',
  category: 'writing',
  title: 'Agir sur plusieurs entrées à la fois',
  summary: 'Sélectionnez des entrées dans le journal, puis supprimez, archivez, taguez, déplacez, partagez ou reformulez-les ensemble, ou faites-en un livre.',
  route: '/journal',
  related: ['entry-actions', 'recycle-bin', 'move-to-diary', 'also-in-other-diaries', 'entry-visibility', 'book-sources', 'rephrase'],
  sections: [
    {
      heading: 'Sélectionner des entrées',
      steps: [
        'Dans **Écriture** › **Journal**, appuyez sur **Sélectionner** au-dessus de la liste. Une case apparaît sur chaque entrée.',
        'Cochez les entrées voulues, ou **Tout sélectionner** pour les entrées déjà chargées (quand d’autres correspondent, la case dit combien elle en sélectionne sur combien).',
        'Une barre apparaît avec ce que vous pouvez en faire, et le nombre d’entrées sélectionnées.',
      ],
      paragraphs: [
        'Réglez d’abord le journal, la recherche et les filtres pour réduire la liste, par exemple à un tag ou à un mois. **Effacer** décoche tout, et **Annuler la sélection** en sort.',
      ],
      screenshot: {
        id: 'bulk-bar',
        alt: 'La barre des actions groupées qui indique 2 sélectionnées, avec Supprimer, Rendre public, Rendre privé, Archiver, Désarchiver, Faire un livre, Partager avec des personnes choisies, Reformuler, Ajouter des tags, Déplacer vers le journal, Aussi dans… et Effacer, au-dessus du journal et de son entrée cochée Balade au bord de la rivière.',
        caption: 'Deux entrées sélectionnées, et ce que vous pouvez en faire.',
      },
    },
    {
      heading: 'Ce que vous pouvez faire',
      steps: [
        '**Supprimer** les envoie à la corbeille, avec **Annuler** pendant 10 secondes.',
        '**Rendre public** ou **Rendre privé** change qui les lit ; **Partager avec des personnes choisies** les partage toutes avec les mêmes personnes.',
        '**Archiver** et **Désarchiver** les cachent du journal ou les y ramènent.',
        '**Ajouter des tags** ajoute les tags choisis à chacune, en gardant ceux qu’elle a.',
        '**Déplacer vers le journal** les met dans un autre journal, et **Aussi dans…** les affiche aussi dans d’autres journaux, ou les en retire.',
        '**Reformuler** les réécrit avec l’IA, et **Faire un livre** ouvre le convertisseur de livre avec elles.',
      ],
    },
  ],
  tips: [
    'Rendre des entrées publiques vérifie d’abord les personnes qu’elles nomment, comme pour une seule entrée.',
    'Un message indique quand une action groupée n’a pas pu être faite, et une reformulation groupée compte les entrées changées, laissées telles quelles et non reformulées.',
  ],
  limits: [
    'Une action groupée ne change que vos propres entrées : celles d’un autre membre d’un journal partagé restent telles quelles, et les capsules temporelles scellées gardent leurs tags, leur journal et leur visibilité.',
    'Une entrée porte au plus 20 tags : **Ajouter des tags** s’arrête là.',
    '**Rendre public**, **Reformuler** et **Faire un livre** ne sont pas proposés quand le partage public, l’IA ou le convertisseur de livre est désactivé, et **Rendre public** non plus quand **Partager dans le fil public** est désactivé.',
  ],
};

export default article;
