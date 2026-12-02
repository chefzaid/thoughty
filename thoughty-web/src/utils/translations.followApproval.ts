import type { Language } from './translations';

/**
 * The switches of Profile › Public entries and what they change elsewhere: Followers by approval (follow requests both
 * ways, and the teaser of an entry not yet readable) and Share in the public feed (ADR 0028).
 */
export type FollowApprovalTranslationKey =
  | 'askToFollowAuthor'
  | 'followRequestedAuthor'
  | 'cancelFollowRequest'
  | 'feedTeaserNote'
  | 'feedTeaserRequested'
  | 'followRequestsTitle'
  | 'followRequestsSentTitle'
  | 'followRequestsCount'
  | 'approveFollowRequest'
  | 'declineFollowRequest'
  | 'followRequestApproveError'
  | 'followersByApproval'
  | 'followersByApprovalDescription'
  | 'followApprovalLoadError'
  | 'followApprovalSaveError'
  | 'followApprovalTurnedOn'
  | 'followApprovalTurnedOff'
  | 'followApprovalApproved_one'
  | 'followApprovalApproved_other'
  | 'followApprovalOffTitle'
  | 'followApprovalOffMessage_one'
  | 'followApprovalOffMessage_other'
  | 'followApprovalOffConfirm'
  | 'notificationFollowRequest'
  | 'publicFeedSetting'
  | 'publicFeedSettingDescription'
  | 'publicFeedLoadError'
  | 'publicFeedSaveError'
  | 'publicFeedTurnedOn'
  | 'publicFeedTurnedOff'
  | 'publicFeedMadePrivate_one'
  | 'publicFeedMadePrivate_other'
  | 'publicFeedOffTitle'
  | 'publicFeedOffMessage'
  | 'publicFeedOffConfirm'
  | 'publicFeedOffVisibility'
  | 'publicFeedOffFeedNote';

export const followApprovalTranslations: Record<Language, Record<FollowApprovalTranslationKey, string>> = {
  en: {
    askToFollowAuthor: 'Ask to follow',
    followRequestedAuthor: 'Requested',
    cancelFollowRequest: 'Withdraw your request to follow {username}',
    feedTeaserNote: 'Only the followers {username} approves can read this entry. Ask to follow to read it.',
    feedTeaserRequested: 'You asked to follow {username}. This entry opens once they approve.',
    followRequestsTitle: 'Asking to follow you',
    followRequestsSentTitle: 'Waiting for approval',
    followRequestsCount: 'Requests: {count}',
    approveFollowRequest: 'Approve {username}',
    declineFollowRequest: 'Decline {username}',
    followRequestApproveError: 'This request could not be approved. Please try again.',
    followersByApproval: 'Followers by approval',
    followersByApprovalDescription:
      'New followers ask first, and only the followers you approve read your public entries: others see only their day and title. The followers you already have stay. Approve or decline requests in the feed’s Following tab; nobody is told about a decline.',
    followApprovalLoadError: 'Followers by approval could not be loaded.',
    followApprovalSaveError: 'Followers by approval could not be changed. Please try again.',
    followApprovalTurnedOn: 'Followers by approval is on.',
    followApprovalTurnedOff: 'Followers by approval is off.',
    followApprovalApproved_one: 'Followers by approval is off: {count} waiting request was approved.',
    followApprovalApproved_other: 'Followers by approval is off: {count} waiting requests were approved.',
    followApprovalOffTitle: 'Turn off followers by approval?',
    followApprovalOffMessage_one:
      'The {count} request still waiting will be approved, and anyone will be able to follow you and read your public entries.',
    followApprovalOffMessage_other:
      'The {count} requests still waiting will be approved, and anyone will be able to follow you and read your public entries.',
    followApprovalOffConfirm: 'Turn off and approve',
    notificationFollowRequest: '{username} asks to follow you. Approve or decline in the feed’s Following tab',
    publicFeedSetting: 'Share in the public feed',
    publicFeedSettingDescription:
      'On, you can make an entry public: it shows in the feed, where readers can follow you, like and comment. Off, none of your entries can be public, and you are left out of the feed, the leaderboard and karma; you can still read the feed, follow, like, comment and share with selected people. New entries are private either way.',
    publicFeedLoadError: 'Share in the public feed could not be loaded.',
    publicFeedSaveError: 'Share in the public feed could not be changed. Please try again.',
    publicFeedTurnedOn: 'Share in the public feed is on. Your entries stay private until you make one public.',
    publicFeedTurnedOff: 'Share in the public feed is off.',
    publicFeedMadePrivate_one: 'Share in the public feed is off: {count} public entry is now private.',
    publicFeedMadePrivate_other: 'Share in the public feed is off: {count} public entries are now private.',
    publicFeedOffTitle: 'Stop sharing in the public feed?',
    publicFeedOffMessage:
      'Every public entry becomes private, and so does a public default for new entries or a diary. Entries shared with selected people stay shared with them. Turning it back on makes nothing public again.',
    publicFeedOffConfirm: 'Stop sharing',
    publicFeedOffVisibility: 'Share in the public feed is off in your profile, so entries cannot be made public.',
    publicFeedOffFeedNote:
      'You are not sharing in the public feed, so none of your entries shows here. Turn on Share in the public feed in your profile to make an entry public.',
  },
  fr: {
    askToFollowAuthor: 'Demander à suivre',
    followRequestedAuthor: 'Demande envoyée',
    cancelFollowRequest: 'Retirer votre demande pour suivre {username}',
    feedTeaserNote: 'Seuls les abonnés approuvés par {username} peuvent lire cette entrée. Demandez à suivre pour la lire.',
    feedTeaserRequested: 'Vous avez demandé à suivre {username}. Cette entrée s’ouvrira dès son approbation.',
    followRequestsTitle: 'Demandent à vous suivre',
    followRequestsSentTitle: 'En attente d’approbation',
    followRequestsCount: 'Demandes : {count}',
    approveFollowRequest: 'Approuver {username}',
    declineFollowRequest: 'Refuser {username}',
    followRequestApproveError: 'Cette demande n’a pas pu être approuvée. Veuillez réessayer.',
    followersByApproval: 'Abonnés sur approbation',
    followersByApprovalDescription:
      'Les nouveaux abonnés demandent d’abord, et seuls ceux que vous approuvez lisent vos entrées publiques : les autres n’en voient que le jour et le titre. Vos abonnés actuels restent. Approuvez ou refusez les demandes dans l’onglet Abonnements du fil ; personne n’est averti d’un refus.',
    followApprovalLoadError: 'Les abonnés sur approbation n’ont pas pu être chargés.',
    followApprovalSaveError: 'Les abonnés sur approbation n’ont pas pu être modifiés. Veuillez réessayer.',
    followApprovalTurnedOn: 'Les abonnés sur approbation sont activés.',
    followApprovalTurnedOff: 'Les abonnés sur approbation sont désactivés.',
    followApprovalApproved_one: 'Les abonnés sur approbation sont désactivés : {count} demande en attente a été approuvée.',
    followApprovalApproved_other: 'Les abonnés sur approbation sont désactivés : {count} demandes en attente ont été approuvées.',
    followApprovalOffTitle: 'Désactiver les abonnés sur approbation ?',
    followApprovalOffMessage_one:
      'La {count} demande encore en attente sera approuvée, et tout le monde pourra vous suivre et lire vos entrées publiques.',
    followApprovalOffMessage_other:
      'Les {count} demandes encore en attente seront approuvées, et tout le monde pourra vous suivre et lire vos entrées publiques.',
    followApprovalOffConfirm: 'Désactiver et approuver',
    notificationFollowRequest: '{username} demande à vous suivre. Approuvez ou refusez dans l’onglet Abonnements du fil',
    publicFeedSetting: 'Partager dans le fil public',
    publicFeedSettingDescription:
      'Activé, vous pouvez rendre une entrée publique : elle apparaît dans le fil, où les lecteurs peuvent vous suivre, aimer et commenter. Désactivé, aucune de vos entrées ne peut être publique, et vous n’apparaissez ni dans le fil, ni dans le classement, ni dans le karma ; vous pouvez toujours lire le fil, suivre, aimer, commenter et partager avec des personnes choisies. Les nouvelles entrées sont privées dans les deux cas.',
    publicFeedLoadError: 'Partager dans le fil public n’a pas pu être chargé.',
    publicFeedSaveError: 'Partager dans le fil public n’a pas pu être modifié. Veuillez réessayer.',
    publicFeedTurnedOn: 'Partager dans le fil public est activé. Vos entrées restent privées tant que vous n’en rendez pas une publique.',
    publicFeedTurnedOff: 'Partager dans le fil public est désactivé.',
    publicFeedMadePrivate_one: 'Partager dans le fil public est désactivé : {count} entrée publique est maintenant privée.',
    publicFeedMadePrivate_other: 'Partager dans le fil public est désactivé : {count} entrées publiques sont maintenant privées.',
    publicFeedOffTitle: 'Ne plus partager dans le fil public ?',
    publicFeedOffMessage:
      'Chaque entrée publique devient privée, tout comme une visibilité par défaut publique pour les nouvelles entrées ou pour un journal. Les entrées partagées avec des personnes choisies le restent. Le réactiver ne rend rien public à nouveau.',
    publicFeedOffConfirm: 'Ne plus partager',
    publicFeedOffVisibility: 'Partager dans le fil public est désactivé dans votre profil : les entrées ne peuvent pas devenir publiques.',
    publicFeedOffFeedNote:
      'Vous ne partagez pas dans le fil public : aucune de vos entrées n’apparaît ici. Activez Partager dans le fil public dans votre profil pour rendre une entrée publique.',
  },
};
