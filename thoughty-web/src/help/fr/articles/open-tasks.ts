import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'open-tasks',
  category: 'writing',
  title: 'Suivre vos tâches',
  summary: 'Écrivez des tâches dans vos entrées Markdown, cochez-les dans le journal, et voyez tout ce qui reste à faire sur une seule page.',
  route: '/tasks',
  related: ['markdown', 'link-entries', 'shared-diaries', 'import-google-keep', 'privacy-blur'],
  sections: [
    {
      heading: 'Écrire une tâche',
      steps: [
        'Activez le Markdown dans l’éditeur avec **MD**.',
        'Commencez une ligne par `- [ ]` et écrivez la tâche, par exemple `- [ ] Appeler le vélociste`.',
        'Enregistrez l’entrée. Dans le journal, chaque tâche est une case à cocher sans ouvrir l’éditeur.',
      ],
    },
    {
      heading: 'Voir toutes les tâches à faire',
      steps: [
        'Ouvrez **Écriture** › **Tâches**.',
        'Choisissez un journal dans les onglets, ou **Tous les journaux**. Les tâches à faire de chaque entrée sont listées sous sa date et son titre, les entrées les plus récentes d’abord.',
        'Cochez une tâche une fois faite : son entrée est cochée aussi, et elle reste sur la page, faite, jusqu’à ce que vous partiez, pour pouvoir la décocher aussitôt en cas d’erreur.',
        '**Ouvrir l’entrée** vous emmène à l’entrée dans votre journal.',
      ],
      screenshot: {
        id: 'open-tasks',
        alt: 'La page Tâches à faire : le message de la tâche cochée, le nombre de tâches à faire, puis Appeler le vélociste sous Un réveil tout doux, et les tâches du Programme du week-end, la première cochée et barrée, chaque entrée avec Ouvrir l’entrée.',
        caption: 'Tout ce qui reste à faire, regroupé par entrée.',
      },
    },
  ],
  tips: [
    'Cocher une tâche change son entrée, et ce changement est gardé dans l’historique de l’entrée comme tout autre.',
    'Les entrées archivées comptent toujours : leurs tâches restent à faire.',
    'Dans un journal partagé, chaque membre peut cocher chaque tâche.',
  ],
  limits: [
    'Seules les entrées Markdown ont des tâches. Les lignes d’un bloc de code, les capsules temporelles scellées et la corbeille sont laissées de côté.',
    'La page montre 50 tâches à la fois, avec **Suivante** et **Précédente**.',
    'Si l’entrée a changé sur un autre appareil depuis l’ouverture de la page, la coche est refusée et la liste est relue, pour ne jamais cocher la mauvaise ligne.',
    'Le mode calme cache le nombre de tâches à faire.',
  ],
};

export default article;
