import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'saved-entries',
  category: 'sharing-and-social',
  title: 'Enregistrer des entrées pour les relire',
  summary: 'Gardez les entrées d’autres auteurs dans une liste privée. L’auteur n’en est pas averti.',
  route: '/feed',
  related: ['the-feed', 'likes-and-comments', 'mute-and-block'],
  sections: [
    {
      heading: 'Enregistrer une entrée',
      steps: [
        'Sous l’entrée d’un autre auteur dans le fil, appuyez sur **Enregistrer** (le marque-page).',
        'Retrouvez-la dans l’onglet **Enregistrées** du fil, la dernière enregistrée en premier.',
        'Appuyez de nouveau sur le marque-page pour la retirer de la liste.',
      ],
      paragraphs: [
        'Vous seul voyez votre liste. L’auteur n’en est pas averti, et un enregistrement ne compte dans aucun j’aime, karma, badge ni classement.',
      ],
    },
  ],
  limits: [
    'Une entrée quitte définitivement toutes les listes dès qu’elle n’est plus partagée : rendue privée ou verrouillée, archivée, modérée ou supprimée.',
    'Bloquer un auteur, ou être bloqué par lui, retire définitivement ses entrées de votre liste.',
    'Vos propres entrées ne peuvent pas être enregistrées.',
  ],
};

export default article;
