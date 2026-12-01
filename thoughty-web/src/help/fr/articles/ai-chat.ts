import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-chat',
  category: 'ai',
  title: 'Parler de vos entrées avec l’IA',
  summary: 'Discutez d’une entrée avec l’IA et reprenez la discussion plus tard, partagez cette discussion sous l’entrée, ou interrogez l’IA sur plusieurs entrées à la fois.',
  route: '/journal',
  related: ['entry-summary', 'meaning-search', 'filters', 'diary-ai-choice', 'entry-visibility', 'likes-and-comments'],
  sections: [
    {
      heading: 'Discuter d’une entrée',
      steps: [
        'Sur l’entrée, appuyez sur **Discuter de cette entrée** (la bulle), puis sur **Avec l’IA**. Quand le partage est désactivé, le bouton ouvre directement la discussion.',
        'Posez une question dans **Message à l’IA**, par exemple ce qui ressort, et appuyez sur `Entrée`.',
        'Fermez la fenêtre quand vous avez fini. La discussion est gardée avec l’entrée, et reprend là où vous l’avez laissée.',
      ],
      screenshot: {
        id: 'ai-entry-chat',
        alt: 'La fenêtre Chat IA avec l’entrée Balade au bord de la rivière en haut, une question demandant pourquoi cette balade a fait autant de bien, et la réponse de l’IA sur le fait de ralentir et la lumière sur l’eau.',
        caption: 'Une discussion sur une entrée, gardée avec elle.',
      },
      paragraphs: [
        '**Exporter le chat** télécharge l’entrée et toute la conversation dans un fichier texte, dans votre langue.',
      ],
    },
    {
      heading: 'Partager une discussion sous son entrée',
      steps: [
        'Rendez l’entrée publique, ou partagez-la avec des personnes choisies.',
        'Ouvrez sa discussion et appuyez sur **Partager sous l’entrée**, sous l’entrée en haut de la discussion.',
        'Les lecteurs de l’entrée voient désormais **Discussion IA partagée** sous elle dans leur fil. Ce bouton ouvre une copie de la discussion, en lecture seule, qu’ils peuvent aimer et commenter.',
      ],
      screenshot: {
        id: 'ai-chat-shared',
        alt: 'La fenêtre Discussion IA partagée par maya : une note disant qu’il s’agit d’une copie en lecture seule partagée le 14 mai 2026, la question de maya sur la marchande de cerises, la réponse de l’IA sur les petits rituels, 3 J’aime, le bouton Signaler cette discussion IA, et un commentaire de sam au-dessus du champ Écrire un commentaire.',
        caption: 'Une discussion que maya a partagée sous son entrée, telle que ses lecteurs la voient.',
      },
      paragraphs: [
        'Les lecteurs voient la discussion telle qu’elle était au moment du partage. Ce que vous envoyez ensuite à l’IA reste pour vous jusqu’à ce que vous appuyiez sur **Mettre à jour la copie partagée** ; les J’aime et les commentaires restent.',
        'La discussion partagée a exactement les lecteurs de l’entrée. Dès que l’entrée redevient privée, part à la corbeille ou est masquée par la modération, la discussion disparaît aussitôt pour tous les autres ; elle revient si vous partagez à nouveau l’entrée.',
        '**Ne plus partager** la retire définitivement, avec ses J’aime et ses commentaires, après confirmation. Ses J’aime et ses commentaires vous sont signalés par la cloche.',
      ],
    },
    {
      heading: 'Discuter des entrées que vous regardez',
      steps: [
        'Dans le journal, réglez le journal, la recherche et les filtres voulus, par exemple un tag ou une période de vie.',
        'Appuyez sur **Discuter** dans les outils du journal, à côté de **Lire**.',
        'Si vous voulez, limitez-la sous **Seulement les entrées datées**, **Du** un jour **Au** un autre.',
        'Interrogez-la sur des thèmes, des changements ou des habitudes. Chaque réponse dit combien d’entrées elle a lues et liste les **Entrées citées**, qui s’ouvrent dans le lecteur.',
      ],
      paragraphs: [
        'Cette conversation n’est pas gardée : elle dure tant que le journal reste ouvert avec les mêmes filtres. **Nouvelle conversation** recommence, et permet de changer les dates.',
      ],
    },
  ],
  tips: [
    'L’IA est une compagne d’écriture, pas une thérapeute. Si vous écrivez être en danger, elle dit qu’elle est une IA et vous oriente vers des personnes qui peuvent aider, et Thoughty affiche des lignes d’écoute à côté de la discussion dès que vos mots l’appellent.',
  ],
  limits: [
    'La discussion sur une entrée envoie l’entrée et la conversation jusque-là. **Discuter** envoie au plus vos 50 entrées correspondantes les plus récentes, chacune coupée à 1 500 caractères.',
    'Les capsules temporelles scellées, la corbeille et les entrées verrouillées (sauf déverrouillées) ne sont jamais lues.',
    'Une discussion dans un journal réglé sur **Mon propre modèle uniquement** reste dans votre navigateur : elle ne peut pas être partagée.',
    'Aucune des deux n’est proposée pour un journal dont l’**IA** est **Désactivée**. **Discuter** laisse aussi de côté les journaux sur **Demander à chaque fois** ou **Mon propre modèle uniquement**, et une discussion dans un journal qui demande montre chaque message avant son envoi.',
  ],
};

export default article;
