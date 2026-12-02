import type { Language } from './translations';

/** Shared diaries: sharing a diary in Manage Diaries, the invites, the diary tabs and who wrote and changed an entry. */
export type SharedDiariesTranslationKey =
  | 'sharedDiaryShare'
  | 'sharedDiaryShareHint'
  | 'sharedDiaryMembersTitle'
  | 'sharedDiaryHint'
  | 'sharedDiaryOwner'
  | 'sharedDiaryCoWriter'
  | 'sharedDiaryInvited'
  | 'sharedDiaryYou'
  | 'sharedDiaryInviteLabel'
  | 'sharedDiaryInviteChoose'
  | 'sharedDiaryInviteSubmit'
  | 'sharedDiaryInviteNone'
  | 'sharedDiaryFull'
  | 'sharedDiaryNotShareable'
  | 'sharedDiaryCancelInvite'
  | 'sharedDiaryRemove'
  | 'sharedDiaryRemoveTitle'
  | 'sharedDiaryRemoveConfirm'
  | 'sharedDiaryInvitesTitle'
  | 'sharedDiaryInviteFrom'
  | 'sharedDiaryAccept'
  | 'sharedDiaryDecline'
  | 'sharedWithYouTitle'
  | 'sharedWithYouHint'
  | 'sharedDiaryOwnedBy'
  | 'sharedDiaryLeave'
  | 'sharedDiaryLeaveTitle'
  | 'sharedDiaryLeaveConfirm'
  | 'sharedDiaryExportMine'
  | 'sharedDiaryExported'
  | 'sharedDiaryBadge'
  | 'sharedDiaryWrittenBy'
  | 'sharedDiaryWrittenByYou'
  | 'sharedDiaryWrittenByFormer'
  | 'sharedDiaryFormerMember'
  | 'sharedDiaryEditedBy'
  | 'sharedDiaryAuthorOnly'
  | 'notificationDiaryInvite'
  | 'sharedDiariesLoadError'
  | 'sharedDiaryInviteError'
  | 'sharedDiaryRemoveError'
  | 'sharedDiaryLeaveError'
  | 'sharedDiaryAnswerError'
  | 'sharedDiaryExportError'
  | 'sharedDiarySetByOwner'
  | 'sharedDiaryStatsNote'
  | 'sharedDiaryStatsWriters'
  | 'sharedDiaryStatsWriter'
  | 'sharedDiaryStatsEntries'
  | 'sharedDiaryStatsWords'
  | 'sharedDiaryExportWhole'
  | 'sharedDiaryExportOwn'
  | 'sharedDiaryImportInto';

export const sharedDiariesTranslations: Record<Language, Record<SharedDiariesTranslationKey, string>> = {
  en: {
    sharedDiaryShare: 'Share',
    sharedDiaryShareHint: 'Share this diary with co-writers',
    sharedDiaryMembersTitle: 'Writers of {name}',
    sharedDiaryHint: 'Invite writers who follow you and whom you follow. Once they accept, every writer in this diary can write, edit, delete and restore any of its entries. Each entry keeps who wrote it, and its history shows who changed it.',
    sharedDiaryOwner: 'Owner',
    sharedDiaryCoWriter: 'Co-writer',
    sharedDiaryInvited: 'Invited',
    sharedDiaryYou: '{username} (you)',
    sharedDiaryInviteLabel: 'Writer to invite',
    sharedDiaryInviteChoose: 'Choose a writer',
    sharedDiaryInviteSubmit: 'Invite',
    sharedDiaryInviteNone: 'No one else to invite: only writers who follow you and whom you follow can be.',
    sharedDiaryFull: 'This diary has {limit} writers, invites included: as many as it can hold.',
    sharedDiaryNotShareable: 'Your default diary, a locked diary and your memoir’s diary cannot be shared.',
    sharedDiaryCancelInvite: 'Cancel invite',
    sharedDiaryRemove: 'Remove',
    sharedDiaryRemoveTitle: 'Remove {username}?',
    sharedDiaryRemoveConfirm: '{username} will no longer see or write in {name}. The entries they wrote stay in it, as yours, and become private.',
    sharedDiaryInvitesTitle: 'Invitations',
    sharedDiaryInviteFrom: '{username} invites you to write in {diary}',
    sharedDiaryAccept: 'Accept',
    sharedDiaryDecline: 'Decline',
    sharedWithYouTitle: 'Shared with you',
    sharedWithYouHint: 'Diaries other writers shared with you. You write in them as a co-writer.',
    sharedDiaryOwnedBy: 'Owned by {username}',
    sharedDiaryLeave: 'Leave',
    sharedDiaryLeaveTitle: 'Leave {name}?',
    sharedDiaryLeaveConfirm: 'The entries you wrote in {name} stay in it, as {username}’s, and you will no longer see them. To keep a copy, press Export my entries first.',
    sharedDiaryExportMine: 'Export my entries',
    sharedDiaryExported: 'Your entries in {name} were downloaded.',
    sharedDiaryBadge: 'Shared diary',
    sharedDiaryWrittenBy: 'Written by {username}',
    sharedDiaryWrittenByYou: 'Written by you',
    sharedDiaryWrittenByFormer: 'Written by {username}, who left the diary',
    sharedDiaryFormerMember: 'a former member',
    sharedDiaryEditedBy: 'Changed by {username}',
    sharedDiaryAuthorOnly: 'Only {username} can change who reads this entry',
    notificationDiaryInvite: '{username} invited you to write in {diary}',
    sharedDiariesLoadError: 'The shared diaries could not be loaded.',
    sharedDiaryInviteError: 'The invite could not be sent.',
    sharedDiaryRemoveError: 'This writer could not be removed.',
    sharedDiaryLeaveError: 'You could not leave this diary. Try again.',
    sharedDiaryAnswerError: 'Your answer could not be saved. Try again.',
    sharedDiaryExportError: 'Your entries could not be downloaded.',
    sharedDiarySetByOwner: '{username} chooses its AI ({mode}) and its starting template. Your entries here start private.',
    sharedDiaryStatsNote: 'These stats count every member’s entries of {name} that you can read. Your streak, your goals, your personal records and the AI analyses count your own entries only.',
    sharedDiaryStatsWriters: 'Writers of {name}',
    sharedDiaryStatsWriter: 'Writer',
    sharedDiaryStatsEntries: 'Entries',
    sharedDiaryStatsWords: 'Words',
    sharedDiaryExportWhole: 'You own {name}: its exports and books hold every member’s entries that you can read, each with its writer. Other members’ sealed and locked entries and their places stay out, and no AI writes the book. Importing and deleting all entries touch only your own.',
    sharedDiaryExportOwn: 'Only your own entries of {name} go into its exports and books: its owner alone makes those of the whole diary. Deleting all entries removes only yours.',
    sharedDiaryImportInto: 'Entries you import into {name} are yours and start private, like the others you write there.',
  },
  fr: {
    sharedDiaryShare: 'Partager',
    sharedDiaryShareHint: 'Partager ce journal avec des coauteurs',
    sharedDiaryMembersTitle: 'Auteurs de {name}',
    sharedDiaryHint: 'Invitez des auteurs qui vous suivent et que vous suivez. Une fois l’invitation acceptée, chaque auteur de ce journal peut écrire, modifier, supprimer et restaurer n’importe laquelle de ses entrées. Chaque entrée garde qui l’a écrite, et son historique montre qui l’a modifiée.',
    sharedDiaryOwner: 'Propriétaire',
    sharedDiaryCoWriter: 'Coauteur',
    sharedDiaryInvited: 'Invitation envoyée',
    sharedDiaryYou: '{username} (vous)',
    sharedDiaryInviteLabel: 'Auteur à inviter',
    sharedDiaryInviteChoose: 'Choisir un auteur',
    sharedDiaryInviteSubmit: 'Inviter',
    sharedDiaryInviteNone: 'Personne d’autre à inviter : seuls les auteurs qui vous suivent et que vous suivez peuvent l’être.',
    sharedDiaryFull: 'Ce journal compte {limit} auteurs, invitations comprises : autant qu’il peut en accueillir.',
    sharedDiaryNotShareable: 'Votre journal par défaut, un journal verrouillé et le journal de vos mémoires ne peuvent pas être partagés.',
    sharedDiaryCancelInvite: 'Annuler l’invitation',
    sharedDiaryRemove: 'Retirer',
    sharedDiaryRemoveTitle: 'Retirer {username} ?',
    sharedDiaryRemoveConfirm: '{username} ne verra plus {name} et n’y écrira plus. Les entrées qu’il a écrites y restent, à vous, et deviennent privées.',
    sharedDiaryInvitesTitle: 'Invitations',
    sharedDiaryInviteFrom: '{username} vous invite à écrire dans {diary}',
    sharedDiaryAccept: 'Accepter',
    sharedDiaryDecline: 'Refuser',
    sharedWithYouTitle: 'Partagés avec vous',
    sharedWithYouHint: 'Les journaux que d’autres auteurs ont partagés avec vous. Vous y écrivez en coauteur.',
    sharedDiaryOwnedBy: 'Appartient à {username}',
    sharedDiaryLeave: 'Quitter',
    sharedDiaryLeaveTitle: 'Quitter {name} ?',
    sharedDiaryLeaveConfirm: 'Les entrées que vous avez écrites dans {name} y restent, à {username}, et vous ne les verrez plus. Pour en garder une copie, appuyez d’abord sur Exporter mes entrées.',
    sharedDiaryExportMine: 'Exporter mes entrées',
    sharedDiaryExported: 'Vos entrées de {name} ont été téléchargées.',
    sharedDiaryBadge: 'Journal partagé',
    sharedDiaryWrittenBy: 'Écrit par {username}',
    sharedDiaryWrittenByYou: 'Écrit par vous',
    sharedDiaryWrittenByFormer: 'Écrit par {username}, qui a quitté le journal',
    sharedDiaryFormerMember: 'un ancien membre',
    sharedDiaryEditedBy: 'Modifié par {username}',
    sharedDiaryAuthorOnly: 'Seul {username} peut changer qui lit cette entrée',
    notificationDiaryInvite: '{username} vous a invité à écrire dans {diary}',
    sharedDiariesLoadError: 'Les journaux partagés n’ont pas pu être chargés.',
    sharedDiaryInviteError: 'L’invitation n’a pas pu être envoyée.',
    sharedDiaryRemoveError: 'Cet auteur n’a pas pu être retiré.',
    sharedDiaryLeaveError: 'Vous n’avez pas pu quitter ce journal. Réessayez.',
    sharedDiaryAnswerError: 'Votre réponse n’a pas pu être enregistrée. Réessayez.',
    sharedDiaryExportError: 'Vos entrées n’ont pas pu être téléchargées.',
    sharedDiarySetByOwner: '{username} choisit son IA ({mode}) et son modèle de départ. Vos entrées y commencent privées.',
    sharedDiaryStatsNote: 'Ces statistiques comptent les entrées de {name} de tous ses membres que vous pouvez lire. Votre série, vos objectifs, vos records personnels et les analyses IA ne comptent que vos propres entrées.',
    sharedDiaryStatsWriters: 'Auteurs de {name}',
    sharedDiaryStatsWriter: 'Auteur',
    sharedDiaryStatsEntries: 'Entrées',
    sharedDiaryStatsWords: 'Mots',
    sharedDiaryExportWhole: 'Vous êtes propriétaire de {name} : ses exports et ses livres contiennent les entrées de tous ses membres que vous pouvez lire, chacune avec son auteur. Les entrées scellées et verrouillées des autres membres et leurs lieux restent à l’écart, et aucune IA n’écrit le livre. Importer et supprimer toutes les entrées ne touchent que les vôtres.',
    sharedDiaryExportOwn: 'Seules vos propres entrées de {name} entrent dans ses exports et ses livres : seul son propriétaire fait ceux du journal entier. Supprimer toutes les entrées ne retire que les vôtres.',
    sharedDiaryImportInto: 'Les entrées que vous importez dans {name} sont les vôtres et commencent privées, comme les autres que vous y écrivez.',
  },
  es: {
    sharedDiaryShare: 'Compartir',
    sharedDiaryShareHint: 'Compartir este diario con otras personas que escriban en él',
    sharedDiaryMembersTitle: 'Escritores de {name}',
    sharedDiaryHint:
      'Invita a personas que te siguen y a quienes sigues. Cuando acepten, todas las personas de este diario pueden escribir, editar, eliminar y restaurar cualquiera de sus entradas. Cada entrada conserva quién la escribió, y su historial muestra quién la cambió.',
    sharedDiaryOwner: 'Propietario',
    sharedDiaryCoWriter: 'Coautor',
    sharedDiaryInvited: 'Invitado',
    sharedDiaryYou: '{username} (tú)',
    sharedDiaryInviteLabel: 'Persona que invitar',
    sharedDiaryInviteChoose: 'Elige a una persona',
    sharedDiaryInviteSubmit: 'Invitar',
    sharedDiaryInviteNone:
      'No hay nadie más a quien invitar: solo se puede invitar a personas que te siguen y a quienes sigues.',
    sharedDiaryFull: 'Este diario tiene {limit} personas, invitaciones incluidas: todas las que admite.',
    sharedDiaryNotShareable:
      'Tu diario predeterminado, un diario bloqueado y el diario de tus memorias no se pueden compartir.',
    sharedDiaryCancelInvite: 'Cancelar la invitación',
    sharedDiaryRemove: 'Quitar',
    sharedDiaryRemoveTitle: '¿Quitar a {username}?',
    sharedDiaryRemoveConfirm:
      '{username} ya no verá {name} ni escribirá en él. Las entradas que escribió se quedan en él, como tuyas, y pasan a ser privadas.',
    sharedDiaryInvitesTitle: 'Invitaciones',
    sharedDiaryInviteFrom: '{username} te invita a escribir en {diary}',
    sharedDiaryAccept: 'Aceptar',
    sharedDiaryDecline: 'Rechazar',
    sharedWithYouTitle: 'Compartidos contigo',
    sharedWithYouHint: 'Diarios que otras personas compartieron contigo. Escribes en ellos como coautor.',
    sharedDiaryOwnedBy: 'Propiedad de {username}',
    sharedDiaryLeave: 'Salir',
    sharedDiaryLeaveTitle: '¿Salir de {name}?',
    sharedDiaryLeaveConfirm:
      'Las entradas que escribiste en {name} se quedan en él, como de {username}, y ya no las verás. Para conservar una copia, pulsa primero Exportar mis entradas.',
    sharedDiaryExportMine: 'Exportar mis entradas',
    sharedDiaryExported: 'Se descargaron tus entradas de {name}.',
    sharedDiaryBadge: 'Diario compartido',
    sharedDiaryWrittenBy: 'Escrita por {username}',
    sharedDiaryWrittenByYou: 'Escrita por ti',
    sharedDiaryWrittenByFormer: 'Escrita por {username}, que salió del diario',
    sharedDiaryFormerMember: 'un antiguo miembro',
    sharedDiaryEditedBy: 'Cambiada por {username}',
    sharedDiaryAuthorOnly: 'Solo {username} puede cambiar quién lee esta entrada',
    notificationDiaryInvite: '{username} te invitó a escribir en {diary}',
    sharedDiariesLoadError: 'No se pudieron cargar los diarios compartidos.',
    sharedDiaryInviteError: 'No se pudo enviar la invitación.',
    sharedDiaryRemoveError: 'No se pudo quitar a esta persona.',
    sharedDiaryLeaveError: 'No pudiste salir de este diario. Vuelve a intentarlo.',
    sharedDiaryAnswerError: 'No se pudo guardar tu respuesta. Vuelve a intentarlo.',
    sharedDiaryExportError: 'No se pudieron descargar tus entradas.',
    sharedDiarySetByOwner:
      '{username} elige su IA ({mode}) y su plantilla inicial. Tus entradas aquí empiezan siendo privadas.',
    sharedDiaryStatsNote:
      'Estas estadísticas cuentan todas las entradas de los miembros de {name} que puedes leer. Tu racha, tus objetivos, tus récords personales y los análisis de IA cuentan solo tus propias entradas.',
    sharedDiaryStatsWriters: 'Escritores de {name}',
    sharedDiaryStatsWriter: 'Escritor',
    sharedDiaryStatsEntries: 'Entradas',
    sharedDiaryStatsWords: 'Palabras',
    sharedDiaryExportWhole:
      '{name} es tuyo: sus exportaciones y sus libros contienen todas las entradas de los miembros que puedes leer, cada una con su autor. Las entradas selladas y bloqueadas de los demás miembros y sus lugares quedan fuera, y ninguna IA escribe el libro. Importar y eliminar todas las entradas solo afectan a las tuyas.',
    sharedDiaryExportOwn:
      'Solo tus propias entradas de {name} entran en sus exportaciones y sus libros: solo su propietario crea los de todo el diario. Eliminar todas las entradas solo quita las tuyas.',
    sharedDiaryImportInto:
      'Las entradas que importas en {name} son tuyas y empiezan siendo privadas, como las demás que escribes allí.',
  },
};
