import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'link-entries',
  category: 'writing',
  title: 'Relier des entrées, et répondre à votre moi passé',
  summary: 'Reliez une entrée à une autre par sa date, voyez ce qui y renvoie, répondez à une ancienne entrée ou partez d’elle pour une nouvelle.',
  route: '/journal',
  related: ['composer', 'markdown', 'entry-actions', 'shared-diaries', 'templates', 'open-tasks'],
  sections: [
    {
      heading: 'Renvoyer à une autre entrée',
      paragraphs: [
        'Écrivez le jour entre doubles crochets : `[[2026-05-12]]` renvoie aux entrées de ce jour, et `[[2026-05-12#2]]` à sa deuxième entrée. Dans le journal, le lien ouvre cette entrée, et **Retour à l\'entrée source** vous ramène.',
        'Les entrées d’un même jour sont numérotées : d’abord celles sans heure, dans l’ordre où vous les faites glisser (**Glisser pour réorganiser**), puis celles qui ont une heure, par heure. Le numéro à côté de la date d’une entrée est celui à utiliser, et ajouter ou changer une heure ne le change jamais : vos liens continuent de marcher.',
      ],
    },
    {
      heading: 'Voir ce qui renvoie ici',
      paragraphs: [
        'Une entrée vers laquelle d’autres renvoient les liste sous **Rétroliens**, avec leur nombre. Chacune ouvre l’entrée qui renvoie ici. La liste suit vos changements aussitôt : renvoyez à une entrée, et votre lien y apparaît dès l’enregistrement.',
      ],
    },
    {
      heading: 'Répondre à votre moi passé',
      steps: [
        'Sur une entrée d’un jour passé, appuyez sur **Écrire une réponse** (la flèche courbe à côté de **Modifier**).',
        'L’éditeur s’ouvre avec la première phrase de l’entrée en citation et un lien vers elle, puis une ligne vide où écrire.',
        'Écrivez votre réponse et appuyez sur **Enregistrer**. Elle est datée d’aujourd’hui, et l’ancienne entrée la liste désormais sous **Rétroliens**.',
      ],
      screenshot: {
        id: 'entry-reply',
        alt: 'L’éditeur avec une réponse : la citation « Trop de réunions et pas assez d’air. » de l’entrée du 8 mai, son lien [[2026-05-08#1]], et la réponse écrite en dessous.',
        caption: 'Une réponse cite l’ancienne entrée et y renvoie.',
      },
      paragraphs: [
        'La réponse à une entrée privée est toujours privée, quelle que soit la visibilité par défaut du journal. Elle n’a pas de tag : ajoutez-en un avant d’enregistrer.',
      ],
    },
    {
      heading: 'Partir d’une ancienne entrée',
      steps: [
        'Sur l’entrée, ouvrez **Plus d\'actions** et choisissez **Utiliser comme point de départ**.',
        'L’éditeur se remplit d’une copie fraîche de son texte, de ses tags et de son format, toutes les tâches décochées, prête pour le programme de la semaine ou la liste de bagages.',
      ],
      paragraphs: [
        'La copie laisse de côté le titre, la date, l’heure, l’humeur, les ressentis et les fichiers, et prend la visibilité par défaut du journal. L’ancienne entrée ne change pas.',
      ],
    },
  ],
  tips: [
    'Si l’éditeur contient déjà un brouillon, les deux demandent d’abord **Remplacer votre brouillon ?** : appuyez sur **Remplacer le brouillon**, ou annulez pour le garder.',
    'Dans un journal partagé, ajoutez le nom d’un coauteur pour renvoyer à son entrée : `[[2026-05-12#1@maya]]`.',
  ],
  limits: [
    '**Écrire une réponse** est proposé sur les entrées datées d’avant aujourd’hui, et aucune des deux actions sur une capsule temporelle scellée.',
    'Une image placée dans le texte de l’ancienne entrée devient sa description dans la copie, car l’image reste avec l’ancienne entrée.',
  ],
};

export default article;
