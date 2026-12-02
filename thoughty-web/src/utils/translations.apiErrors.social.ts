import type { Language } from './translations';
import type { ApiErrorTranslationKey } from './translations.apiErrors';

/** The API error codes of sharing: following, comments, messages and groups, audiences, shared diaries, moderation and admin. */
export type SocialApiErrorTranslationKey = Extract<
  ApiErrorTranslationKey,
  | 'apiError_SOCIAL_CANNOT_FOLLOW_SELF'
  | 'apiError_SOCIAL_CANNOT_LIKE_OWN_ENTRY'
  | 'apiError_SOCIAL_CANNOT_LIKE_OWN_COMMENT'
  | 'apiError_SOCIAL_CANNOT_SAVE_OWN_ENTRY'
  | 'apiError_SOCIAL_CANNOT_MUTE_SELF'
  | 'apiError_SOCIAL_CANNOT_BLOCK_SELF'
  | 'apiError_COMMENT_NOT_FOUND'
  | 'apiError_FOLLOW_APPROVAL_REQUIRED'
  | 'apiError_FOLLOW_REQUEST_NOT_FOUND'
  | 'apiError_SOCIAL_CANNOT_MESSAGE_SELF'
  | 'apiError_CONVERSATION_NOT_FOUND'
  | 'apiError_CONVERSATION_READ_ONLY'
  | 'apiError_MESSAGE_REQUEST_PENDING'
  | 'apiError_MESSAGE_REQUEST_NOT_FOUND'
  | 'apiError_MESSAGE_ENTRY_NOT_PUBLIC'
  | 'apiError_MESSAGE_ENTRY_NOT_SHARED'
  | 'apiError_AUDIENCE_REQUIRED'
  | 'apiError_AUDIENCE_NOT_FOLLOWER'
  | 'apiError_READER_LIST_NOT_FOUND'
  | 'apiError_READER_LIST_NAME_TAKEN'
  | 'apiError_READER_LIST_LIMIT_REACHED'
  | 'apiError_MESSAGE_NOT_FOUND'
  | 'apiError_CONVERSATION_NOT_GROUP'
  | 'apiError_GROUP_CREATOR_ONLY'
  | 'apiError_GROUP_FULL'
  | 'apiError_AI_CHAT_NOT_FOUND'
  | 'apiError_AI_CHAT_ENTRY_PRIVATE'
  | 'apiError_AI_CHAT_NOT_SHARED'
  | 'apiError_SOCIAL_CANNOT_LIKE_OWN_AI_CHAT'
  | 'apiError_SHARING_RESTRICTED'
  | 'apiError_PUBLIC_FEED_OFF'
  | 'apiError_REPORT_OWN_ENTRY'
  | 'apiError_REPORT_ALREADY_SENT'
  | 'apiError_ADMIN_ONLY'
  | 'apiError_MODERATION_CASE_NOT_FOUND'
  | 'apiError_MODERATION_ACTION_REQUIRED'
  | 'apiError_MODERATION_DATE_IN_PAST'
  | 'apiError_MODERATION_WRITER_NOT_FOUND'
  | 'apiError_MODERATION_NOTHING_TO_LIFT'
  | 'apiError_ADMIN_WRITER_NOT_FOUND'
  | 'apiError_ADMIN_AI_ACCESS_UNCHANGED'
  | 'apiError_ADMIN_AI_MODEL_NOT_OVERRIDDEN'
  | 'apiError_ADMIN_ANNOUNCEMENT_NONE'
  | 'apiError_ADMIN_MAINTENANCE_UNCHANGED'
  | 'apiError_ADMIN_LIMIT_OUT_OF_RANGE'
  | 'apiError_ADMIN_LIMIT_NOT_OVERRIDDEN'
  | 'apiError_MAINTENANCE_READ_ONLY'
  | 'apiError_ANNOUNCEMENT_NOT_FOUND'
  | 'apiError_COMMENTS_CLOSED'
  | 'apiError_COMMENTS_FOLLOWERS_ONLY'
  | 'apiError_COMMENT_PIN_HIDDEN'
  | 'apiError_SHARED_DIARY_FULL'
  | 'apiError_SHARED_DIARY_OWNER_ONLY'
  | 'apiError_SHARED_DIARY_NOT_SHAREABLE'
  | 'apiError_SHARED_DIARY_ALREADY_MEMBER'
  | 'apiError_SHARED_DIARY_LOCKED_OUT'
  | 'apiError_BOOK_AI_SHARED_ENTRIES'
  | 'apiError_BOOK_SHARED_DIARY_PRIVATE'
  | 'apiError_SHARED_DIARY_INVITE_NOT_FOUND'
  | 'apiError_SHARED_DIARY_AUTHOR_ONLY'
  | 'apiError_ENTRY_DIARIES_LOCKED'
  | 'apiError_ENTRY_DIARIES_MEMOIR'
  | 'apiError_ENTRY_DIARIES_LIMIT'
>;

export const socialApiErrorsTranslations: Record<Language, Record<SocialApiErrorTranslationKey, string>> = {
  en: {
    apiError_SOCIAL_CANNOT_FOLLOW_SELF: 'You cannot follow yourself.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_ENTRY: 'You cannot like your own entry.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_COMMENT: 'You cannot like your own comment.',
    apiError_SOCIAL_CANNOT_SAVE_OWN_ENTRY: 'You cannot save your own entry.',
    apiError_SOCIAL_CANNOT_MUTE_SELF: 'You cannot mute yourself.',
    apiError_SOCIAL_CANNOT_BLOCK_SELF: 'You cannot block yourself.',
    apiError_COMMENT_NOT_FOUND: 'This comment could not be found.',
    apiError_FOLLOW_APPROVAL_REQUIRED:
      'Only the followers its writer approved can read this entry. Ask to follow to read it.',
    apiError_FOLLOW_REQUEST_NOT_FOUND: 'This writer is not asking to follow you any more.',
    apiError_SOCIAL_CANNOT_MESSAGE_SELF: 'You cannot write to yourself.',
    apiError_CONVERSATION_NOT_FOUND: 'This conversation is no longer here.',
    apiError_CONVERSATION_READ_ONLY: 'You can write only to a writer who follows you and whom you follow.',
    apiError_MESSAGE_REQUEST_PENDING: 'Your message request is still waiting for this writer to accept it.',
    apiError_MESSAGE_REQUEST_NOT_FOUND: 'This message request is no longer waiting for you.',
    apiError_MESSAGE_ENTRY_NOT_PUBLIC:
      'Only a public entry, or one shared with selected people, can be shared in a message. Share it first.',
    apiError_MESSAGE_ENTRY_NOT_SHARED:
      'This entry is not shared with everyone this message would reach. Choose someone it is shared with.',
    apiError_AUDIENCE_REQUIRED: 'Choose at least one person or list to share this entry with.',
    apiError_AUDIENCE_NOT_FOLLOWER:
      'Only your approved followers can be chosen. Someone you chose no longer follows you.',
    apiError_READER_LIST_NOT_FOUND: 'This list is no longer here.',
    apiError_READER_LIST_NAME_TAKEN: 'You already have a list with this name.',
    apiError_READER_LIST_LIMIT_REACHED: 'You have 50 lists, as many as you can keep. Delete one to make another.',
    apiError_MESSAGE_NOT_FOUND: 'This message is no longer here.',
    apiError_CONVERSATION_NOT_GROUP: 'This conversation is not a group.',
    apiError_GROUP_CREATOR_ONLY: 'Only the writer who made this group can do this.',
    apiError_GROUP_FULL:
      'This group cannot take more writers: a group holds {groupMembers} at most, its creator included.',
    apiError_AI_CHAT_NOT_FOUND: 'This entry has no AI chat to share yet. Send the AI a message first.',
    apiError_AI_CHAT_ENTRY_PRIVATE:
      'Share the entry first: only the AI chat of a public entry, or of one shared with selected people, can be shared.',
    apiError_AI_CHAT_NOT_SHARED: 'This AI chat is no longer shared.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_AI_CHAT: 'You cannot like your own AI chat.',
    apiError_SHARING_RESTRICTED:
      'Sharing is paused on your account for now, after a moderation decision (see your notifications). You can still write privately.',
    apiError_PUBLIC_FEED_OFF:
      'Share in the public feed is off in your profile, so this cannot be public. You can still share it with selected people.',
    apiError_REPORT_OWN_ENTRY: 'You cannot report your own entry.',
    apiError_REPORT_ALREADY_SENT: 'You already reported this entry. An admin will look at it.',
    apiError_ADMIN_ONLY: 'Only an admin can do this.',
    apiError_MODERATION_CASE_NOT_FOUND:
      'This entry has no open report any more. Another admin may have decided already.',
    apiError_MODERATION_ACTION_REQUIRED:
      'Choose at least one action to uphold the reports, a suspension or a ban but not both, and none to dismiss them.',
    apiError_MODERATION_DATE_IN_PAST: 'Choose a date in the future.',
    apiError_MODERATION_WRITER_NOT_FOUND: 'This writer’s account no longer exists.',
    apiError_MODERATION_NOTHING_TO_LIFT:
      'This writer may share already: another admin may have lifted the restriction, or the suspension ran out.',
    apiError_ADMIN_WRITER_NOT_FOUND: 'No writer has this username or id.',
    apiError_ADMIN_AI_ACCESS_UNCHANGED:
      'AI is already so for this writer: another admin may have changed it. Reload the page.',
    apiError_ADMIN_AI_MODEL_NOT_OVERRIDDEN:
      'This task has no override to clear: another admin may have cleared it. Reload the page.',
    apiError_ADMIN_ANNOUNCEMENT_NONE:
      'No announcement is published: another admin may have unpublished it. Reload the page.',
    apiError_ADMIN_MAINTENANCE_UNCHANGED:
      'Read-only maintenance is already off: another admin may have turned it off. Reload the page.',
    apiError_ADMIN_LIMIT_OUT_OF_RANGE: 'This value is outside the limit’s bounds.',
    apiError_ADMIN_LIMIT_NOT_OVERRIDDEN:
      'This limit is at its default already: another admin may have reset it. Reload the page.',
    apiError_MAINTENANCE_READ_ONLY:
      'Thoughty is read-only for maintenance right now, so nothing was saved. What you wrote is still here: try again once it ends.',
    apiError_ANNOUNCEMENT_NOT_FOUND: 'This announcement is no longer published.',
    apiError_COMMENTS_CLOSED: 'Comments are closed on this entry.',
    apiError_COMMENTS_FOLLOWERS_ONLY: 'Only followers of its writer can comment on this entry.',
    apiError_COMMENT_PIN_HIDDEN: 'Show this comment again before pinning it.',
    apiError_SHARED_DIARY_FULL:
      'This diary already holds as many writers as allowed ({sharedDiaryMembers}), invites included.',
    apiError_SHARED_DIARY_OWNER_ONLY: 'Only the owner of this diary can do this.',
    apiError_SHARED_DIARY_NOT_SHAREABLE: 'Your default diary, a locked diary and your memoir’s diary cannot be shared.',
    apiError_SHARED_DIARY_ALREADY_MEMBER: 'This writer is already in this diary or invited to it.',
    apiError_SHARED_DIARY_LOCKED_OUT: 'A shared diary cannot be locked, made your default diary or hold your memoir.',
    apiError_BOOK_AI_SHARED_ENTRIES:
      'This book holds entries other members of a shared diary wrote, which no AI reads but theirs. Turn off the AI prose and chapter introductions.',
    apiError_BOOK_SHARED_DIARY_PRIVATE:
      'This book holds entries other members of a shared diary wrote, so it stays with them: it cannot be shared by link.',
    apiError_SHARED_DIARY_INVITE_NOT_FOUND: 'This invite is no longer waiting for you.',
    apiError_SHARED_DIARY_AUTHOR_ONLY: 'Only the writer of this entry can do this.',
    apiError_ENTRY_DIARIES_LOCKED:
      'A locked diary’s entries show only in it, and a locked or sealed entry stays out of shared diaries.',
    apiError_ENTRY_DIARIES_MEMOIR: 'Your memoir’s diary keeps only the memoir’s entries.',
    apiError_ENTRY_DIARIES_LIMIT: 'An entry can be in at most 10 other diaries.',
  },
  fr: {
    apiError_SOCIAL_CANNOT_FOLLOW_SELF: 'Vous ne pouvez pas vous suivre vous-même.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_ENTRY: 'Vous ne pouvez pas aimer votre propre entrée.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_COMMENT: 'Vous ne pouvez pas aimer votre propre commentaire.',
    apiError_SOCIAL_CANNOT_SAVE_OWN_ENTRY: 'Vous ne pouvez pas enregistrer votre propre entrée.',
    apiError_SOCIAL_CANNOT_MUTE_SELF: 'Vous ne pouvez pas vous masquer vous-même.',
    apiError_SOCIAL_CANNOT_BLOCK_SELF: 'Vous ne pouvez pas vous bloquer vous-même.',
    apiError_COMMENT_NOT_FOUND: 'Ce commentaire est introuvable.',
    apiError_FOLLOW_APPROVAL_REQUIRED:
      'Seuls les abonnés approuvés par son auteur peuvent lire cette entrée. Demandez à suivre pour la lire.',
    apiError_FOLLOW_REQUEST_NOT_FOUND: 'Cet auteur ne demande plus à vous suivre.',
    apiError_SOCIAL_CANNOT_MESSAGE_SELF: 'Vous ne pouvez pas vous écrire à vous-même.',
    apiError_CONVERSATION_NOT_FOUND: 'Cette conversation n’est plus là.',
    apiError_CONVERSATION_READ_ONLY: 'Vous ne pouvez écrire qu’à un auteur qui vous suit et que vous suivez.',
    apiError_MESSAGE_REQUEST_PENDING: 'Votre demande de message attend encore que cet auteur l’accepte.',
    apiError_MESSAGE_REQUEST_NOT_FOUND: 'Cette demande de message ne vous attend plus.',
    apiError_MESSAGE_ENTRY_NOT_PUBLIC:
      'Seule une entrée publique, ou partagée avec des personnes choisies, peut être partagée dans un message. Partagez-la d’abord.',
    apiError_MESSAGE_ENTRY_NOT_SHARED:
      'Cette entrée n’est pas partagée avec toutes les personnes que ce message atteindrait. Choisissez quelqu’un avec qui elle est partagée.',
    apiError_AUDIENCE_REQUIRED: 'Choisissez au moins une personne ou une liste avec qui partager cette entrée.',
    apiError_AUDIENCE_NOT_FOLLOWER:
      'Seuls vos abonnés approuvés peuvent être choisis. Une personne choisie ne vous suit plus.',
    apiError_READER_LIST_NOT_FOUND: 'Cette liste n’existe plus.',
    apiError_READER_LIST_NAME_TAKEN: 'Vous avez déjà une liste de ce nom.',
    apiError_READER_LIST_LIMIT_REACHED: 'Vous avez 50 listes, le maximum. Supprimez-en une pour en créer une autre.',
    apiError_MESSAGE_NOT_FOUND: 'Ce message n’est plus là.',
    apiError_CONVERSATION_NOT_GROUP: 'Cette conversation n’est pas un groupe.',
    apiError_GROUP_CREATOR_ONLY: 'Seul l’auteur qui a créé ce groupe peut le faire.',
    apiError_GROUP_FULL:
      'Ce groupe ne peut plus accueillir d’auteurs : un groupe en compte {groupMembers} au plus, son créateur compris.',
    apiError_AI_CHAT_NOT_FOUND:
      'Cette entrée n’a pas encore de discussion IA à partager. Envoyez d’abord un message à l’IA.',
    apiError_AI_CHAT_ENTRY_PRIVATE:
      'Partagez d’abord l’entrée : seule la discussion IA d’une entrée publique, ou partagée avec des personnes choisies, peut être partagée.',
    apiError_AI_CHAT_NOT_SHARED: 'Cette discussion IA n’est plus partagée.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_AI_CHAT: 'Vous ne pouvez pas aimer votre propre discussion IA.',
    apiError_SHARING_RESTRICTED:
      'Le partage est suspendu sur votre compte pour le moment, après une décision de modération (voir vos notifications). Vous pouvez toujours écrire en privé.',
    apiError_PUBLIC_FEED_OFF:
      'Partager dans le fil public est désactivé dans votre profil : ceci ne peut donc pas être public. Vous pouvez toujours le partager avec des personnes choisies.',
    apiError_REPORT_OWN_ENTRY: 'Vous ne pouvez pas signaler votre propre entrée.',
    apiError_REPORT_ALREADY_SENT: 'Vous avez déjà signalé cette entrée. Un administrateur va l’examiner.',
    apiError_ADMIN_ONLY: 'Seul un administrateur peut faire cela.',
    apiError_MODERATION_CASE_NOT_FOUND:
      'Cette entrée n’a plus de signalement ouvert. Un autre administrateur a peut-être déjà décidé.',
    apiError_MODERATION_ACTION_REQUIRED:
      'Choisissez au moins une mesure pour donner suite aux signalements, une suspension ou une exclusion mais pas les deux, et aucune pour les classer.',
    apiError_MODERATION_DATE_IN_PAST: 'Choisissez une date à venir.',
    apiError_MODERATION_WRITER_NOT_FOUND: 'Le compte de cet auteur n’existe plus.',
    apiError_MODERATION_NOTHING_TO_LIFT:
      'Cet auteur peut déjà partager : un autre administrateur a peut-être levé la restriction, ou la suspension a pris fin.',
    apiError_ADMIN_WRITER_NOT_FOUND: 'Aucun auteur n’a ce nom d’utilisateur ou cet identifiant.',
    apiError_ADMIN_AI_ACCESS_UNCHANGED:
      'L’IA est déjà ainsi pour cet auteur : un autre administrateur l’a peut-être changée. Rechargez la page.',
    apiError_ADMIN_AI_MODEL_NOT_OVERRIDDEN:
      'Cette tâche n’a pas de remplacement à effacer : un autre administrateur l’a peut-être effacé. Rechargez la page.',
    apiError_ADMIN_ANNOUNCEMENT_NONE:
      'Aucune annonce n’est publiée : un autre administrateur l’a peut-être retirée. Rechargez la page.',
    apiError_ADMIN_MAINTENANCE_UNCHANGED:
      'La maintenance en lecture seule est déjà inactive : un autre administrateur l’a peut-être désactivée. Rechargez la page.',
    apiError_ADMIN_LIMIT_OUT_OF_RANGE: 'Cette valeur sort des bornes de la limite.',
    apiError_ADMIN_LIMIT_NOT_OVERRIDDEN:
      'Cette limite est déjà à sa valeur par défaut : un autre administrateur l’a peut-être rétablie. Rechargez la page.',
    apiError_MAINTENANCE_READ_ONLY:
      'Thoughty est en lecture seule pour maintenance, donc rien n’a été enregistré. Ce que vous avez écrit est toujours là : réessayez une fois la maintenance terminée.',
    apiError_ANNOUNCEMENT_NOT_FOUND: 'Cette annonce n’est plus publiée.',
    apiError_COMMENTS_CLOSED: 'Les commentaires sont fermés sur cette entrée.',
    apiError_COMMENTS_FOLLOWERS_ONLY: 'Seuls les abonnés de son auteur peuvent commenter cette entrée.',
    apiError_COMMENT_PIN_HIDDEN: 'Affichez de nouveau ce commentaire avant de l’épingler.',
    apiError_SHARED_DIARY_FULL:
      'Ce journal compte déjà autant d’auteurs que permis ({sharedDiaryMembers}), invitations comprises.',
    apiError_SHARED_DIARY_OWNER_ONLY: 'Seul le propriétaire de ce journal peut faire cela.',
    apiError_SHARED_DIARY_NOT_SHAREABLE:
      'Votre journal par défaut, un journal verrouillé et le journal de vos mémoires ne peuvent pas être partagés.',
    apiError_SHARED_DIARY_ALREADY_MEMBER: 'Cet auteur est déjà dans ce journal ou y est invité.',
    apiError_SHARED_DIARY_LOCKED_OUT:
      'Un journal partagé ne peut pas être verrouillé, devenir votre journal par défaut ni accueillir vos mémoires.',
    apiError_BOOK_AI_SHARED_ENTRIES:
      'Ce livre contient des entrées écrites par d\'autres membres d\'un journal partagé, qu\'aucune IA ne lit sinon la leur. Désactivez la prose et les introductions de chapitre IA.',
    apiError_BOOK_SHARED_DIARY_PRIVATE:
      'Ce livre contient des entrées écrites par d\'autres membres d\'un journal partagé : il reste entre eux et ne peut pas être partagé par lien.',
    apiError_SHARED_DIARY_INVITE_NOT_FOUND: 'Cette invitation ne vous attend plus.',
    apiError_SHARED_DIARY_AUTHOR_ONLY: 'Seul l’auteur de cette entrée peut faire cela.',
    apiError_ENTRY_DIARIES_LOCKED:
      'Les entrées d’un journal verrouillé ne s’affichent que dans celui-ci, et une entrée verrouillée ou scellée reste hors des journaux partagés.',
    apiError_ENTRY_DIARIES_MEMOIR: 'Le journal de vos mémoires ne garde que les entrées des mémoires.',
    apiError_ENTRY_DIARIES_LIMIT: 'Une entrée peut être dans 10 autres journaux au plus.',
  },
  es: {
    apiError_SOCIAL_CANNOT_FOLLOW_SELF: 'No puedes seguirte a ti mismo.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_ENTRY: 'No puedes darle me gusta a tu propia entrada.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_COMMENT: 'No puedes darle me gusta a tu propio comentario.',
    apiError_SOCIAL_CANNOT_SAVE_OWN_ENTRY: 'No puedes guardar tu propia entrada.',
    apiError_SOCIAL_CANNOT_MUTE_SELF: 'No puedes silenciarte a ti mismo.',
    apiError_SOCIAL_CANNOT_BLOCK_SELF: 'No puedes bloquearte a ti mismo.',
    apiError_COMMENT_NOT_FOUND: 'No se encontró este comentario.',
    apiError_FOLLOW_APPROVAL_REQUIRED:
      'Solo los seguidores que aprobó su autor pueden leer esta entrada. Pide seguirlo para leerla.',
    apiError_FOLLOW_REQUEST_NOT_FOUND: 'Este escritor ya no está pidiendo seguirte.',
    apiError_SOCIAL_CANNOT_MESSAGE_SELF: 'No puedes escribirte a ti mismo.',
    apiError_CONVERSATION_NOT_FOUND: 'Esta conversación ya no está aquí.',
    apiError_CONVERSATION_READ_ONLY: 'Solo puedes escribir a alguien que te sigue y a quien sigues.',
    apiError_MESSAGE_REQUEST_PENDING: 'Tu solicitud de mensaje sigue esperando a que este escritor la acepte.',
    apiError_MESSAGE_REQUEST_NOT_FOUND: 'Esta solicitud de mensaje ya no te está esperando.',
    apiError_MESSAGE_ENTRY_NOT_PUBLIC:
      'Solo una entrada pública, o compartida con personas seleccionadas, se puede compartir en un mensaje. Compártela primero.',
    apiError_MESSAGE_ENTRY_NOT_SHARED:
      'Esta entrada no está compartida con todas las personas a las que llegaría este mensaje. Elige a alguien con quien esté compartida.',
    apiError_AUDIENCE_REQUIRED: 'Elige al menos una persona o una lista con quien compartir esta entrada.',
    apiError_AUDIENCE_NOT_FOLLOWER:
      'Solo se pueden elegir tus seguidores aprobados. Alguien que elegiste ya no te sigue.',
    apiError_READER_LIST_NOT_FOUND: 'Esta lista ya no está aquí.',
    apiError_READER_LIST_NAME_TAKEN: 'Ya tienes una lista con este nombre.',
    apiError_READER_LIST_LIMIT_REACHED: 'Tienes 50 listas, todas las que puedes tener. Elimina una para crear otra.',
    apiError_MESSAGE_NOT_FOUND: 'Este mensaje ya no está aquí.',
    apiError_CONVERSATION_NOT_GROUP: 'Esta conversación no es un grupo.',
    apiError_GROUP_CREATOR_ONLY: 'Solo el escritor que creó este grupo puede hacer esto.',
    apiError_GROUP_FULL:
      'Este grupo no admite más escritores: un grupo tiene como máximo {groupMembers}, contando a su creador.',
    apiError_AI_CHAT_NOT_FOUND:
      'Esta entrada todavía no tiene un chat con la IA que compartir. Envíale primero un mensaje a la IA.',
    apiError_AI_CHAT_ENTRY_PRIVATE:
      'Comparte primero la entrada: solo se puede compartir el chat con la IA de una entrada pública, o compartida con personas seleccionadas.',
    apiError_AI_CHAT_NOT_SHARED: 'Este chat con la IA ya no está compartido.',
    apiError_SOCIAL_CANNOT_LIKE_OWN_AI_CHAT: 'No puedes darle me gusta a tu propio chat con la IA.',
    apiError_SHARING_RESTRICTED:
      'Compartir está en pausa en tu cuenta por ahora, tras una decisión de moderación (consulta tus notificaciones). Puedes seguir escribiendo en privado.',
    apiError_PUBLIC_FEED_OFF:
      'Compartir en el feed público está desactivado en tu perfil, así que esto no puede ser público. Puedes compartirlo con personas seleccionadas.',
    apiError_REPORT_OWN_ENTRY: 'No puedes reportar tu propia entrada.',
    apiError_REPORT_ALREADY_SENT: 'Ya reportaste esta entrada. Un administrador la revisará.',
    apiError_ADMIN_ONLY: 'Solo un administrador puede hacer esto.',
    apiError_MODERATION_CASE_NOT_FOUND:
      'Esta entrada ya no tiene ningún reporte abierto. Puede que otro administrador ya haya decidido.',
    apiError_MODERATION_ACTION_REQUIRED:
      'Elige al menos una medida para confirmar los reportes, una suspensión o una expulsión pero no ambas, y ninguna para desestimarlos.',
    apiError_MODERATION_DATE_IN_PAST: 'Elige una fecha futura.',
    apiError_MODERATION_WRITER_NOT_FOUND: 'La cuenta de este escritor ya no existe.',
    apiError_MODERATION_NOTHING_TO_LIFT:
      'Puede que este escritor ya pueda compartir: otro administrador pudo levantar la restricción, o la suspensión terminó.',
    apiError_ADMIN_WRITER_NOT_FOUND: 'Ningún escritor tiene este nombre de usuario o ID.',
    apiError_ADMIN_AI_ACCESS_UNCHANGED:
      'La IA ya está así para este escritor: puede que otro administrador la haya cambiado. Recarga la página.',
    apiError_ADMIN_AI_MODEL_NOT_OVERRIDDEN:
      'Esta tarea no tiene ningún cambio que quitar: puede que otro administrador lo haya quitado. Recarga la página.',
    apiError_ADMIN_ANNOUNCEMENT_NONE:
      'No hay ningún anuncio publicado: puede que otro administrador lo haya retirado. Recarga la página.',
    apiError_ADMIN_MAINTENANCE_UNCHANGED:
      'El mantenimiento de solo lectura ya está desactivado: puede que otro administrador lo haya desactivado. Recarga la página.',
    apiError_ADMIN_LIMIT_OUT_OF_RANGE: 'Este valor está fuera de los márgenes del límite.',
    apiError_ADMIN_LIMIT_NOT_OVERRIDDEN:
      'Este límite ya tiene su valor predeterminado: puede que otro administrador lo haya restablecido. Recarga la página.',
    apiError_MAINTENANCE_READ_ONLY:
      'Thoughty está en solo lectura por mantenimiento en este momento, así que no se guardó nada. Lo que escribiste sigue aquí: vuelve a intentarlo cuando termine.',
    apiError_ANNOUNCEMENT_NOT_FOUND: 'Este anuncio ya no está publicado.',
    apiError_COMMENTS_CLOSED: 'Los comentarios están cerrados en esta entrada.',
    apiError_COMMENTS_FOLLOWERS_ONLY: 'Solo los seguidores de su autor pueden comentar esta entrada.',
    apiError_COMMENT_PIN_HIDDEN: 'Vuelve a mostrar este comentario antes de fijarlo.',
    apiError_SHARED_DIARY_FULL:
      'Este diario ya tiene tantos escritores como se permite ({sharedDiaryMembers}), invitaciones incluidas.',
    apiError_SHARED_DIARY_OWNER_ONLY: 'Solo el propietario de este diario puede hacer esto.',
    apiError_SHARED_DIARY_NOT_SHAREABLE:
      'Tu diario predeterminado, un diario bloqueado y el diario de tus memorias no se pueden compartir.',
    apiError_SHARED_DIARY_ALREADY_MEMBER: 'Este escritor ya está en este diario o ya está invitado.',
    apiError_SHARED_DIARY_LOCKED_OUT:
      'Un diario compartido no se puede bloquear, convertir en tu diario predeterminado ni contener tus memorias.',
    apiError_BOOK_AI_SHARED_ENTRIES:
      'Este libro contiene entradas que escribieron otros miembros de un diario compartido, que ninguna IA lee salvo la suya. Desactiva la prosa con IA y las introducciones de los capítulos.',
    apiError_BOOK_SHARED_DIARY_PRIVATE:
      'Este libro contiene entradas que escribieron otros miembros de un diario compartido, así que se queda entre ustedes: no se puede compartir por enlace.',
    apiError_SHARED_DIARY_INVITE_NOT_FOUND: 'Esta invitación ya no te está esperando.',
    apiError_SHARED_DIARY_AUTHOR_ONLY: 'Solo el autor de esta entrada puede hacer esto.',
    apiError_ENTRY_DIARIES_LOCKED:
      'Las entradas de un diario bloqueado solo se muestran en él, y una entrada bloqueada o sellada queda fuera de los diarios compartidos.',
    apiError_ENTRY_DIARIES_MEMOIR: 'El diario de tus memorias solo guarda las entradas de las memorias.',
    apiError_ENTRY_DIARIES_LIMIT: 'Una entrada puede estar como máximo en otros 10 diarios.',
  },
};
