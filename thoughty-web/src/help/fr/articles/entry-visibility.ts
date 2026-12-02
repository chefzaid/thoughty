import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-visibility',
  category: 'sharing-and-social',
  title: 'Choisir qui lit une entrée',
  summary: 'Chaque entrée est privée, publique ou partagée avec des personnes choisies. Changez-le en écrivant, sur l’entrée, ou pour plusieurs entrées à la fois.',
  route: '/journal',
  related: ['share-with-selected-people', 'the-feed', 'private-share-links', 'share-as-image', 'diaries', 'sharing-paused', 'pin-lock'],
  sections: [
    {
      heading: 'Privée, publique ou personnes choisies',
      paragraphs: [
        '**Privé** : vous seul la lisez. C’est ainsi que commence chaque entrée, sauf si vous choisissez autrement.',
        '**Public** : elle apparaît dans **Social** › **Fil public**, où les auteurs connectés peuvent la lire, l’aimer, la commenter et l’enregistrer. Les personnes non connectées ne la voient jamais.',
        '**Personnes choisies** : seuls les abonnés approuvés que vous choisissez la lisent, dans leur fil.',
      ],
    },
    {
      heading: 'La changer',
      steps: [
        'Dans la zone d’écriture ou l’éditeur d’entrée, appuyez sur le bouton du cadenas pour passer de **Privé** à **Public** : il montre un cadenas tant que l’entrée est privée, et devient un globe vert une fois qu’elle est publique.',
        'Pour la partager avec quelques personnes, appuyez plutôt sur le bouton aux deux personnes à côté, **Partager avec des personnes choisies**.',
        'Sur une entrée enregistrée, appuyez sur le même bouton de sa carte. Sur une entrée publique, il la rend de nouveau privée.',
        'Pour changer plusieurs entrées, sélectionnez-les dans le journal et utilisez **Rendre public** ou **Rendre privé** dans la barre qui apparaît.',
      ],
    },
    {
      heading: 'Avant qu’une entrée devienne publique',
      paragraphs: [
        'Si l’entrée nomme des personnes, par une mention `@` ou un nom de votre page Personnes, une fenêtre les liste d’abord. Choisissez pour chacune ses initiales ou un mot comme « une amie », puis appuyez sur **Remplacer** pour changer les mots sans rien partager encore, ou sur **Partager quand même** pour partager le texte tel quel. La vérification se fait dans votre navigateur ; rien n’en est envoyé.',
      ],
    },
  ],
  tips: [
    'La **Visibilité par défaut** d’un journal, dans **Gérer les journaux**, peut faire commencer ses nouvelles entrées en public. Le choix fait sur chaque entrée l’emporte toujours.',
    'Une discussion IA que vous avez partagée sous une entrée a les mêmes lecteurs que l’entrée : rendre l’entrée privée masque aussitôt la discussion, et partager à nouveau l’entrée la fait revenir.',
  ],
  limits: [
    'Une capsule temporelle et une entrée verrouillée par votre code PIN restent privées.',
    'Votre serveur peut mettre le partage en pause. Les nouvelles entrées sont alors enregistrées en privé et rien ne peut devenir public, tandis que les entrées déjà publiques le restent.',
    'Les humeurs et les ressentis ne sont jamais montrés dans le fil, et un lieu n’est jamais partagé.',
    'Tant que **Partager dans le fil public** est désactivé dans **Profil**, aucune entrée ne peut devenir publique. Le partage avec des personnes choisies fonctionne toujours.',
  ],
};

export default article;
