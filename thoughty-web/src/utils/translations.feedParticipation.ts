import type { Language } from './translations';

/** Share in the public feed (ADR 0028): the switch in Profile › Public entries, and what it changes elsewhere. */
export type FeedParticipationTranslationKey =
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

export const feedParticipationTranslations: Record<Language, Record<FeedParticipationTranslationKey, string>> = {
  en: {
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
