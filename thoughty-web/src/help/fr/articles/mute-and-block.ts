import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'mute-and-block',
  category: 'sharing-and-social',
  title: 'Masquer ou bloquer un auteur',
  summary: 'Gardez un auteur hors de votre fil, ou faites que lui et vous ne puissiez plus vous voir ni vous joindre. Aucun n’en est averti.',
  route: '/feed',
  related: ['report-an-entry', 'follow-writers', 'comment-controls', 'message-requests', 'shared-diaries'],
  sections: [
    {
      heading: 'Masquer ou bloquer depuis le fil',
      steps: [
        'Appuyez sur le bouton ⋯ à côté du nom de l’auteur dans le fil.',
        'Choisissez de le masquer ou de le bloquer. Bloquer demande de confirmer avec **Bloquer**.',
      ],
      screenshot: {
        id: 'writer-menu',
        alt: 'Le menu à côté du nom de maya dans le fil : Écrire à maya, Masquer maya, Bloquer maya et Signaler cette entrée.',
        caption: 'Le même menu permet d’écrire à l’auteur ou de signaler l’entrée.',
      },
    },
    {
      heading: 'Ce que fait chacun',
      paragraphs: [
        'Masquer retire aussitôt ses entrées de vos onglets **Communauté** et **Abonnements**, et ses commentaires de toutes les conversations que vous lisez. Un abonnement et votre liste d’entrées enregistrées restent. Ses messages comptent toujours à côté de **Messages**, mais restent hors de la cloche.',
        'Bloquer met fin aux abonnements entre vous dans les deux sens, et retire chacun de vous du fil, des commentaires, des abonnés, du classement, des entrées enregistrées et des messages de l’autre. Aucun de vous ne peut suivre l’autre, ni commenter, aimer ou enregistrer ses entrées.',
      ],
    },
    {
      heading: 'Annuler',
      steps: [
        'Ouvrez **Profil** › **Confidentialité** › **Auteurs masqués et bloqués**.',
        'Appuyez sur **Ne plus masquer** ou **Débloquer** à côté de l’auteur.',
      ],
      paragraphs: [
        'Débloquer ne rétablit ni les abonnements ni les entrées enregistrées.',
      ],
    },
  ],
  tips: [
    'Pour qu’un administrateur examine une entrée, signalez-la depuis le même menu.',
  ],
  limits: [
    'L’auteur n’est jamais averti que vous l’avez masqué ou bloqué.',
    'Bloquer un auteur le retire aussi de vos journaux partagés, et vous des siens. Les entrées qu’il a écrites dans les vôtres y restent, à vous.',
  ],
};

export default article;
