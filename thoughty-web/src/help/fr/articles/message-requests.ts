import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'message-requests',
  category: 'messages',
  title: 'Les demandes de message',
  summary: 'Laissez les auteurs avec qui vous ne vous suivez pas l’un l’autre vous envoyer un premier message, et répondez à celles que vous recevez.',
  route: '/messages',
  related: ['messages', 'mute-and-block', 'followers-by-approval', 'delete-messages'],
  sections: [
    {
      heading: 'Accepter les demandes',
      steps: [
        'Ouvrez **Profil** › **Entrées publiques**.',
        'Activez **Accepter les demandes de message des auteurs que je ne suis pas en retour**. C’est enregistré aussitôt, et désactivé tant que vous ne l’activez pas.',
      ],
    },
    {
      heading: 'Répondre à une demande',
      paragraphs: [
        'Les demandes attendent dans **Messages** sous **Demandes**, à côté de **Conversations**, avec leur nombre. Elles arrivent discrètement : aucune notification, aucun e-mail, et elles ne comptent pas comme non lues.',
        'Ouvrez-en une pour lire son message, puis choisissez **Accepter** pour en faire une conversation ordinaire, **Refuser** pour la supprimer pour vous, ou bloquez son auteur.',
      ],
      screenshot: {
        id: 'message-request',
        alt: 'L’onglet Demandes, Demandes (1), avec une demande d’ines ouverte : son message sur les radis, la note disant qu’ines ne vous suit pas en retour, et les boutons Accepter, Refuser et Bloquer ines.',
        caption: 'Une demande, c’est un message qui attend votre réponse.',
      },
    },
    {
      heading: 'Envoyer une demande',
      steps: [
        'Dans le fil, appuyez sur le bouton ⋯ à côté du nom de l’auteur et choisissez de lui écrire.',
        'Écrivez un message et appuyez sur **Envoyer**.',
      ],
      paragraphs: [
        'Si vous vous suivez l’un l’autre, il part comme un message ordinaire. Sinon, il part en demande, et vous pourrez écrire de nouveau dès qu’elle sera acceptée.',
      ],
    },
  ],
  limits: [
    'Une demande n’atteint un auteur que s’il accepte les demandes et que vous pouvez voir ses entrées publiques. Sinon, la fenêtre dit que vous ne pouvez pas lui écrire pour l’instant, sans raison, pour que personne ne puisse savoir qui accepte les demandes.',
    'Un auteur refusé n’en est pas averti, et ne peut plus vous écrire tant que vous ne vous suivez pas l’un l’autre.',
    'Désactiver l’option garde les demandes déjà en attente.',
    'Vous pouvez envoyer jusqu’à 10 demandes par heure.',
  ],
};

export default article;
