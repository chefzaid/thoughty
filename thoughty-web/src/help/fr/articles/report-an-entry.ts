import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'report-an-entry',
  category: 'moderation',
  title: 'Signaler une entrée',
  summary: 'Signalez à un administrateur une entrée du fil qui ne devrait pas y être. L’auteur ne sait jamais qui l’a signalée.',
  route: '/feed',
  related: ['moderation-decisions', 'mute-and-block', 'comment-controls', 'the-feed'],
  sections: [
    {
      heading: 'La signaler',
      steps: [
        'Dans le fil, appuyez sur le bouton ⋯ à côté du nom de l’auteur et choisissez **Signaler cette entrée**.',
        'Choisissez pourquoi : **Violence ou menaces**, **Haine**, **Harcèlement**, **Automutilation**, **Contenu sexuel**, **Spam** ou **Autre chose**.',
        'Si vous le souhaitez, ajoutez une note pour l’administrateur, jusqu’à 500 caractères. Seul l’administrateur la lit.',
        'Appuyez sur **Envoyer le signalement**.',
      ],
      screenshot: {
        id: 'report-dialog',
        alt: 'La fenêtre Signaler cette entrée de sam : Pourquoi la signalez-vous ? avec Spam choisi parmi les sept raisons, une note pour l’administrateur, et les boutons Annuler et Envoyer le signalement.',
        caption: 'L’auteur ne sait jamais qui a signalé son entrée.',
      },
    },
    {
      heading: 'Ce qui se passe ensuite',
      paragraphs: [
        'D’abord, un pré-examen par l’IA lit le titre et le texte de l’entrée et donne au signalement une gravité, pour que les plus sérieux soient examinés en premier. Il ne voit jamais qui a signalé, votre note ni le nom de l’auteur.',
        'Ensuite, un administrateur lit l’entrée avec les signalements et décide : la laisser, ou agir, par exemple en demandant à l’auteur de la rendre privée ou en la masquant du fil. Vous restez anonyme du début à la fin.',
      ],
    },
  ],
  tips: [
    'Pour **Automutilation**, la fenêtre liste aussi des lignes d’écoute à appeler tout de suite, pour l’auteur ou pour vous.',
    'Pour ne plus voir un auteur tout de suite, masquez-le ou bloquez-le depuis le même menu.',
    'Pour signaler la discussion IA qu’un auteur a partagée sous une entrée, ouvrez-la avec **Discussion IA partagée** et appuyez sur **Signaler cette discussion IA** : les mêmes motifs, une fois par discussion, en plus d’un éventuel signalement de l’entrée.',
  ],
  limits: [
    'Vous pouvez signaler une entrée que vous pouvez lire dans le fil, une seule fois, et jamais la vôtre ni l’aperçu d’un auteur qui approuve ses abonnés.',
    'Vous pouvez envoyer jusqu’à 10 signalements par heure.',
    'Le pré-examen par l’IA n’a pas lieu quand aucune IA n’est configurée, que l’IA est désactivée sur votre serveur, ou que le journal de l’entrée tient ses entrées à l’écart de l’IA. Le signalement va tout de même à un administrateur.',
    'Rien ne peut être signalé tant que votre serveur a mis le partage en pause.',
  ],
};

export default article;
