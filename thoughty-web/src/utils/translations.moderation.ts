import type { Language } from './translations';

/**
 * Reporting a shared entry from the feed, the admins' moderation page (its restricted writers and lifting a
 * restriction included), the notices a writer gets about a decision, and appealing one through the Contact page.
 */
export type ModerationTranslationKey =
  | 'reportEntry'
  | 'reportEntryTitle'
  | 'reportEntryIntro'
  | 'reportReasonLegend'
  | 'reportReasonViolence'
  | 'reportReasonHate'
  | 'reportReasonHarassment'
  | 'reportReasonSelfHarm'
  | 'reportReasonSexual'
  | 'reportReasonSpam'
  | 'reportReasonOther'
  | 'reportNoteLabel'
  | 'reportNoteHint'
  | 'reportChooseReason'
  | 'reportSend'
  | 'reportSending'
  | 'reportSentTitle'
  | 'reportSent'
  | 'reportSelfHarmIntro'
  | 'reportError'
  | 'notificationModeration_request_private'
  | 'notificationModeration_hide_entry'
  | 'notificationModeration_remove_entry'
  | 'notificationModeration_auto_hide'
  | 'notificationModeration_suspend'
  | 'notificationModeration_ban'
  | 'notificationModeration_lift'
  | 'notificationModerationReason'
  | 'notificationModerationEntry'
  | 'notificationModerationAppeal'
  | 'moderation'
  | 'moderationIntro'
  | 'moderationEmpty'
  | 'moderationLoadError'
  | 'moderationReporters_one'
  | 'moderationReporters_other'
  | 'moderationFirstReported'
  | 'moderationWriter'
  | 'moderationWriterSuspended'
  | 'moderationWriterBanned'
  | 'moderationVisibility_public'
  | 'moderationVisibility_selected'
  | 'moderationVisibility_private'
  | 'moderationStatus_hidden'
  | 'moderationStatus_removed'
  | 'moderationStatus_under_review'
  | 'moderationReasonsHeading'
  | 'moderationReasonCount'
  | 'moderationAiHeading'
  | 'moderationSeverity_high'
  | 'moderationSeverity_medium'
  | 'moderationSeverity_low'
  | 'moderationSeverity_none'
  | 'moderationSeverityUnknown'
  | 'moderationAi_pending'
  | 'moderationAi_not_checked'
  | 'moderationNotesHeading'
  | 'moderationDecisionLegend'
  | 'moderationUphold'
  | 'moderationDismiss'
  | 'moderationReasonLabel'
  | 'moderationActionsLegend'
  | 'moderationActionPrivate'
  | 'moderationActionPrivateBy'
  | 'moderationHideLabel'
  | 'moderationHideNone'
  | 'moderationHideHidden'
  | 'moderationHideRemoved'
  | 'moderationActionSuspend'
  | 'moderationActionSuspendUntil'
  | 'moderationActionBan'
  | 'moderationSubmitUphold'
  | 'moderationSubmitDismiss'
  | 'moderationSaving'
  | 'moderationDecided'
  | 'moderationPickAction'
  | 'moderationPickDate'
  | 'moderationSuspendOrBan'
  | 'moderationDecisionError'
  | 'moderationRestrictedHeading'
  | 'moderationRestrictedIntro'
  | 'moderationRestrictedEmpty'
  | 'moderationRestrictedLoadError'
  | 'moderationRestrictedBanned'
  | 'moderationRestrictedCase_suspend'
  | 'moderationRestrictedCase_ban'
  | 'moderationRestrictedCaseEntry'
  | 'moderationRestrictedCaseDeleted'
  | 'moderationRestrictedNoCase'
  | 'moderationLift'
  | 'moderationLiftNoteLabel'
  | 'moderationLiftHint'
  | 'moderationLiftNoteRequired'
  | 'moderationLifted'
  | 'moderationLiftError'
  | 'contactAppealNote';

export const moderationTranslations: Record<Language, Record<ModerationTranslationKey, string>> = {
  en: {
    reportEntry: 'Report this entry',
    reportEntryTitle: 'Report this entry by {username}',
    reportEntryIntro: 'An admin reads every report and decides what to do. {username} is never told who reported it.',
    reportReasonLegend: 'Why are you reporting it?',
    reportReasonViolence: 'Violence or threats',
    reportReasonHate: 'Hate',
    reportReasonHarassment: 'Harassment',
    reportReasonSelfHarm: 'Self-harm',
    reportReasonSexual: 'Sexual content',
    reportReasonSpam: 'Spam',
    reportReasonOther: 'Something else',
    reportNoteLabel: 'Anything the admin should know (optional)',
    reportNoteHint: 'Up to 500 characters. Only the admin reads it.',
    reportChooseReason: 'Choose a reason.',
    reportSend: 'Send report',
    reportSending: 'Sending…',
    reportSentTitle: 'Report sent',
    reportSent: 'Thank you. An admin will look at this entry.',
    reportSelfHarmIntro: 'If you are worried about them, or about yourself, you can talk to someone now:',
    reportError: 'The report could not be sent. Try again.',
    notificationModeration_request_private: 'An admin asks you to make {entry} private by {deadline}. If it is still shared then, it will be hidden from the feed.',
    notificationModeration_hide_entry: 'An admin hid {entry} from the feed.',
    notificationModeration_remove_entry: 'An admin removed {entry} from the feed.',
    notificationModeration_auto_hide: 'The deadline passed with {entry} still shared, so it is now hidden from the feed.',
    notificationModeration_suspend: 'An admin suspended your sharing until {until}. Your private journal is not affected.',
    notificationModeration_ban: 'An admin stopped your sharing for good. Your private journal is not affected.',
    notificationModeration_lift: 'Your public sharing is restored. Entries hidden by moderation stay hidden.',
    notificationModerationReason: 'Reason: {reason}.',
    notificationModerationEntry: 'your entry',
    notificationModerationAppeal: 'Appeal this decision',
    moderation: 'Moderation',
    moderationIntro: 'Entries readers reported, the most severe first. Read each one, then dismiss the reports or uphold them with the actions it calls for. Every decision is logged, and the writer is never told who reported.',
    moderationEmpty: 'No open report. Nothing waits for a decision.',
    moderationLoadError: 'The reports could not be loaded.',
    moderationReporters_one: 'Reported by {count} reader',
    moderationReporters_other: 'Reported by {count} readers',
    moderationFirstReported: 'First reported {date}',
    moderationWriter: 'By {username}, {date}',
    moderationWriterSuspended: 'Sharing suspended until {date}',
    moderationWriterBanned: 'Banned from sharing',
    moderationVisibility_public: 'Public',
    moderationVisibility_selected: 'Shared with selected people',
    moderationVisibility_private: 'Private now',
    moderationStatus_hidden: 'Hidden from the feed',
    moderationStatus_removed: 'Removed from the feed',
    moderationStatus_under_review: 'Under review',
    moderationReasonsHeading: 'Reasons given',
    moderationReasonCount: '{reason}: {count}',
    moderationAiHeading: 'AI pre-check',
    moderationSeverity_high: 'High severity',
    moderationSeverity_medium: 'Medium severity',
    moderationSeverity_low: 'Low severity',
    moderationSeverity_none: 'Nothing found',
    moderationSeverityUnknown: 'Not rated by the AI',
    moderationAi_pending: 'Waiting for the AI pre-check',
    moderationAi_not_checked: 'Not checked by AI (none set up, the diary keeps its entries from AI, or it failed)',
    moderationNotesHeading: 'Notes from readers',
    moderationDecisionLegend: 'Decision',
    moderationUphold: 'Uphold the reports',
    moderationDismiss: 'Dismiss the reports',
    moderationReasonLabel: 'Reason the writer is told',
    moderationActionsLegend: 'Actions',
    moderationActionPrivate: 'Ask the writer to make it private',
    moderationActionPrivateBy: 'By',
    moderationHideLabel: 'In the feed',
    moderationHideNone: 'Leave it there',
    moderationHideHidden: 'Hide it',
    moderationHideRemoved: 'Remove it',
    moderationActionSuspend: 'Suspend the writer from sharing',
    moderationActionSuspendUntil: 'Until',
    moderationActionBan: 'Ban the writer from sharing for good',
    moderationSubmitUphold: 'Uphold',
    moderationSubmitDismiss: 'Dismiss',
    moderationSaving: 'Saving…',
    moderationDecided: 'Decision saved for the entry by {username}.',
    moderationPickAction: 'Choose at least one action.',
    moderationPickDate: 'Choose a date for each action that needs one.',
    moderationSuspendOrBan: 'Choose a suspension or a ban, not both.',
    moderationDecisionError: 'The decision could not be saved.',
    moderationRestrictedHeading: 'Restricted writers',
    moderationRestrictedIntro: 'Writers suspended or banned from sharing now. Lifting a restriction lets them share again at once and tells them in their notifications. Entries moderation hid or removed stay hidden: lifting does not bring them back.',
    moderationRestrictedEmpty: 'No writer is suspended or banned from sharing.',
    moderationRestrictedLoadError: 'The restricted writers could not be loaded.',
    moderationRestrictedBanned: 'Banned from sharing since {date}',
    moderationRestrictedCase_suspend: 'Suspended on {date} for {entry}.',
    moderationRestrictedCase_ban: 'Banned on {date} for {entry}.',
    moderationRestrictedCaseEntry: 'the entry of {date}',
    moderationRestrictedCaseDeleted: 'an entry since deleted',
    moderationRestrictedNoCase: 'No decision is logged for this restriction.',
    moderationLift: 'Lift restriction',
    moderationLiftNoteLabel: 'Why lift it (required)',
    moderationLiftHint: 'Kept in the moderation log, for admins alone. {username} is told their public sharing is restored; entries hidden by moderation stay hidden.',
    moderationLiftNoteRequired: 'Write a note saying why.',
    moderationLifted: '{username} may share again.',
    moderationLiftError: 'The restriction could not be lifted.',
    contactAppealNote: 'You are appealing a moderation decision. Say which entry or decision it is about and why you disagree: a person reads every appeal and answers by email.',
  },
  fr: {
    reportEntry: 'Signaler cette entrée',
    reportEntryTitle: 'Signaler cette entrée de {username}',
    reportEntryIntro: 'Un administrateur lit chaque signalement et décide de la suite. {username} ne saura jamais qui l’a signalée.',
    reportReasonLegend: 'Pourquoi la signalez-vous ?',
    reportReasonViolence: 'Violence ou menaces',
    reportReasonHate: 'Haine',
    reportReasonHarassment: 'Harcèlement',
    reportReasonSelfHarm: 'Automutilation',
    reportReasonSexual: 'Contenu sexuel',
    reportReasonSpam: 'Spam',
    reportReasonOther: 'Autre chose',
    reportNoteLabel: 'Ce que l’administrateur devrait savoir (facultatif)',
    reportNoteHint: 'Jusqu’à 500 caractères. Seul l’administrateur le lit.',
    reportChooseReason: 'Choisissez une raison.',
    reportSend: 'Envoyer le signalement',
    reportSending: 'Envoi…',
    reportSentTitle: 'Signalement envoyé',
    reportSent: 'Merci. Un administrateur va examiner cette entrée.',
    reportSelfHarmIntro: 'Si vous vous inquiétez pour cette personne, ou pour vous, vous pouvez parler à quelqu’un dès maintenant :',
    reportError: 'Le signalement n’a pas pu être envoyé. Réessayez.',
    notificationModeration_request_private: 'Un administrateur vous demande de rendre {entry} privée d’ici le {deadline}. Si elle est encore partagée à cette date, elle sera masquée du fil.',
    notificationModeration_hide_entry: 'Un administrateur a masqué {entry} du fil.',
    notificationModeration_remove_entry: 'Un administrateur a retiré {entry} du fil.',
    notificationModeration_auto_hide: 'La date limite est passée alors que {entry} était encore partagée : elle est désormais masquée du fil.',
    notificationModeration_suspend: 'Un administrateur a suspendu vos partages jusqu’au {until}. Votre journal privé n’est pas concerné.',
    notificationModeration_ban: 'Un administrateur a mis fin à vos partages définitivement. Votre journal privé n’est pas concerné.',
    notificationModeration_lift: 'Vos partages publics sont rétablis. Les entrées masquées par la modération le restent.',
    notificationModerationReason: 'Raison : {reason}.',
    notificationModerationEntry: 'votre entrée',
    notificationModerationAppeal: 'Contester cette décision',
    moderation: 'Modération',
    moderationIntro: 'Les entrées signalées par des lecteurs, les plus graves d’abord. Lisez chacune, puis classez les signalements ou donnez-leur suite avec les mesures qu’elle appelle. Chaque décision est consignée, et l’auteur ne sait jamais qui a signalé.',
    moderationEmpty: 'Aucun signalement ouvert. Rien n’attend de décision.',
    moderationLoadError: 'Les signalements n’ont pas pu être chargés.',
    moderationReporters_one: 'Signalée par {count} lecteur',
    moderationReporters_other: 'Signalée par {count} lecteurs',
    moderationFirstReported: 'Premier signalement le {date}',
    moderationWriter: 'Par {username}, le {date}',
    moderationWriterSuspended: 'Partages suspendus jusqu’au {date}',
    moderationWriterBanned: 'Exclu des partages',
    moderationVisibility_public: 'Publique',
    moderationVisibility_selected: 'Partagée avec des personnes choisies',
    moderationVisibility_private: 'Désormais privée',
    moderationStatus_hidden: 'Masquée du fil',
    moderationStatus_removed: 'Retirée du fil',
    moderationStatus_under_review: 'En cours d’examen',
    moderationReasonsHeading: 'Raisons données',
    moderationReasonCount: '{reason} : {count}',
    moderationAiHeading: 'Pré-examen par l’IA',
    moderationSeverity_high: 'Gravité élevée',
    moderationSeverity_medium: 'Gravité moyenne',
    moderationSeverity_low: 'Gravité faible',
    moderationSeverity_none: 'Rien de trouvé',
    moderationSeverityUnknown: 'Non évaluée par l’IA',
    moderationAi_pending: 'En attente du pré-examen par l’IA',
    moderationAi_not_checked: 'Non examinée par l’IA (aucune configurée, le journal tient ses entrées à l’écart de l’IA, ou elle a échoué)',
    moderationNotesHeading: 'Notes des lecteurs',
    moderationDecisionLegend: 'Décision',
    moderationUphold: 'Donner suite aux signalements',
    moderationDismiss: 'Classer les signalements',
    moderationReasonLabel: 'Raison communiquée à l’auteur',
    moderationActionsLegend: 'Mesures',
    moderationActionPrivate: 'Demander à l’auteur de la rendre privée',
    moderationActionPrivateBy: 'D’ici le',
    moderationHideLabel: 'Dans le fil',
    moderationHideNone: 'La laisser',
    moderationHideHidden: 'La masquer',
    moderationHideRemoved: 'La retirer',
    moderationActionSuspend: 'Suspendre les partages de l’auteur',
    moderationActionSuspendUntil: 'Jusqu’au',
    moderationActionBan: 'Exclure l’auteur des partages définitivement',
    moderationSubmitUphold: 'Donner suite',
    moderationSubmitDismiss: 'Classer',
    moderationSaving: 'Enregistrement…',
    moderationDecided: 'Décision enregistrée pour l’entrée de {username}.',
    moderationPickAction: 'Choisissez au moins une mesure.',
    moderationPickDate: 'Choisissez une date pour chaque mesure qui en demande une.',
    moderationSuspendOrBan: 'Choisissez une suspension ou une exclusion, pas les deux.',
    moderationDecisionError: 'La décision n’a pas pu être enregistrée.',
    moderationRestrictedHeading: 'Auteurs restreints',
    moderationRestrictedIntro: 'Les auteurs dont les partages sont suspendus ou exclus en ce moment. Lever une restriction leur permet de partager de nouveau aussitôt et le leur dit dans leurs notifications. Les entrées masquées ou retirées par la modération le restent : lever la restriction ne les rétablit pas.',
    moderationRestrictedEmpty: 'Aucun auteur n’a de partages suspendus ou exclus.',
    moderationRestrictedLoadError: 'Les auteurs restreints n’ont pas pu être chargés.',
    moderationRestrictedBanned: 'Exclu des partages depuis le {date}',
    moderationRestrictedCase_suspend: 'Suspendu le {date} pour {entry}.',
    moderationRestrictedCase_ban: 'Exclu le {date} pour {entry}.',
    moderationRestrictedCaseEntry: 'l’entrée du {date}',
    moderationRestrictedCaseDeleted: 'une entrée supprimée depuis',
    moderationRestrictedNoCase: 'Aucune décision n’est consignée pour cette restriction.',
    moderationLift: 'Lever la restriction',
    moderationLiftNoteLabel: 'Pourquoi la lever (obligatoire)',
    moderationLiftHint: 'Conservée dans le journal de modération, pour les administrateurs seuls. {username} apprend que ses partages publics sont rétablis ; les entrées masquées par la modération le restent.',
    moderationLiftNoteRequired: 'Écrivez une note qui dit pourquoi.',
    moderationLifted: '{username} peut de nouveau partager.',
    moderationLiftError: 'La restriction n’a pas pu être levée.',
    contactAppealNote: 'Vous contestez une décision de modération. Dites de quelle entrée ou de quelle décision il s’agit et pourquoi vous n’êtes pas d’accord : une personne lit chaque contestation et répond par e-mail.',
  },
  es: {
    reportEntry: 'Reportar esta entrada',
    reportEntryTitle: 'Reportar esta entrada de {username}',
    reportEntryIntro:
      'Un administrador lee cada reporte y decide qué hacer. A {username} nunca se le dice quién la reportó.',
    reportReasonLegend: '¿Por qué la reportas?',
    reportReasonViolence: 'Violencia o amenazas',
    reportReasonHate: 'Odio',
    reportReasonHarassment: 'Acoso',
    reportReasonSelfHarm: 'Autolesiones',
    reportReasonSexual: 'Contenido sexual',
    reportReasonSpam: 'Spam',
    reportReasonOther: 'Otra cosa',
    reportNoteLabel: 'Algo que el administrador deba saber (opcional)',
    reportNoteHint: 'Hasta 500 caracteres. Solo lo lee el administrador.',
    reportChooseReason: 'Elige un motivo.',
    reportSend: 'Enviar el reporte',
    reportSending: 'Enviando…',
    reportSentTitle: 'Reporte enviado',
    reportSent: 'Gracias. Un administrador revisará esta entrada.',
    reportSelfHarmIntro: 'Si te preocupa esa persona, o te preocupas por ti, puedes hablar con alguien ahora:',
    reportError: 'No se pudo enviar el reporte. Vuelve a intentarlo.',
    notificationModeration_request_private:
      'Un administrador te pide que hagas privada {entry} antes del {deadline}. Si para entonces sigue compartida, se ocultará del feed.',
    notificationModeration_hide_entry: 'Un administrador ocultó {entry} del feed.',
    notificationModeration_remove_entry: 'Un administrador retiró {entry} del feed.',
    notificationModeration_auto_hide:
      'El plazo terminó con {entry} todavía compartida, así que ahora está oculta del feed.',
    notificationModeration_suspend:
      'Un administrador suspendió tu opción de compartir hasta el {until}. Tu diario privado no se ve afectado.',
    notificationModeration_ban:
      'Un administrador te quitó para siempre la opción de compartir. Tu diario privado no se ve afectado.',
    notificationModeration_lift:
      'Se restableció tu opción de compartir en público. Las entradas ocultadas por la moderación siguen ocultas.',
    notificationModerationReason: 'Motivo: {reason}.',
    notificationModerationEntry: 'tu entrada',
    notificationModerationAppeal: 'Apelar esta decisión',
    moderation: 'Moderación',
    moderationIntro:
      'Las entradas que reportaron los lectores, las más graves primero. Lee cada una y luego desestima los reportes o confírmalos con las medidas que requiere. Cada decisión queda registrada, y al escritor nunca se le dice quién la reportó.',
    moderationEmpty: 'No hay ningún reporte abierto. Nada espera una decisión.',
    moderationLoadError: 'No se pudieron cargar los reportes.',
    moderationReporters_one: 'Reportada por {count} lector',
    moderationReporters_other: 'Reportada por {count} lectores',
    moderationFirstReported: 'Reportada por primera vez el {date}',
    moderationWriter: 'De {username}, {date}',
    moderationWriterSuspended: 'Opción de compartir suspendida hasta el {date}',
    moderationWriterBanned: 'Sin opción de compartir',
    moderationVisibility_public: 'Pública',
    moderationVisibility_selected: 'Compartida con personas seleccionadas',
    moderationVisibility_private: 'Ahora privada',
    moderationStatus_hidden: 'Oculta del feed',
    moderationStatus_removed: 'Retirada del feed',
    moderationStatus_under_review: 'En revisión',
    moderationReasonsHeading: 'Motivos indicados',
    moderationReasonCount: '{reason}: {count}',
    moderationAiHeading: 'Revisión previa con IA',
    moderationSeverity_high: 'Gravedad alta',
    moderationSeverity_medium: 'Gravedad media',
    moderationSeverity_low: 'Gravedad baja',
    moderationSeverity_none: 'No se encontró nada',
    moderationSeverityUnknown: 'Sin valoración de la IA',
    moderationAi_pending: 'Esperando la revisión previa con IA',
    moderationAi_not_checked:
      'Sin revisar con IA (no hay ninguna configurada, el diario mantiene sus entradas fuera de la IA, o falló)',
    moderationNotesHeading: 'Notas de los lectores',
    moderationDecisionLegend: 'Decisión',
    moderationUphold: 'Confirmar los reportes',
    moderationDismiss: 'Desestimar los reportes',
    moderationReasonLabel: 'Motivo que se le indica al escritor',
    moderationActionsLegend: 'Medidas',
    moderationActionPrivate: 'Pedir al escritor que la haga privada',
    moderationActionPrivateBy: 'Antes del',
    moderationHideLabel: 'En el feed',
    moderationHideNone: 'Dejarla',
    moderationHideHidden: 'Ocultarla',
    moderationHideRemoved: 'Retirarla',
    moderationActionSuspend: 'Suspender la opción de compartir del escritor',
    moderationActionSuspendUntil: 'Hasta el',
    moderationActionBan: 'Quitar para siempre al escritor la opción de compartir',
    moderationSubmitUphold: 'Confirmar',
    moderationSubmitDismiss: 'Desestimar',
    moderationSaving: 'Guardando…',
    moderationDecided: 'Decisión guardada para la entrada de {username}.',
    moderationPickAction: 'Elige al menos una medida.',
    moderationPickDate: 'Elige una fecha para cada medida que la necesite.',
    moderationSuspendOrBan: 'Elige una suspensión o una expulsión, no ambas.',
    moderationDecisionError: 'No se pudo guardar la decisión.',
    moderationRestrictedHeading: 'Escritores con restricciones',
    moderationRestrictedIntro:
      'Los escritores a los que ahora se les suspendió o quitó la opción de compartir. Levantar una restricción les permite volver a compartir de inmediato y se lo indica en sus notificaciones. Las entradas que ocultó o retiró la moderación siguen ocultas: levantar la restricción no las recupera.',
    moderationRestrictedEmpty: 'Ningún escritor tiene suspendida ni quitada la opción de compartir.',
    moderationRestrictedLoadError: 'No se pudieron cargar los escritores con restricciones.',
    moderationRestrictedBanned: 'Sin opción de compartir desde el {date}',
    moderationRestrictedCase_suspend: 'Suspendido el {date} por {entry}.',
    moderationRestrictedCase_ban: 'Expulsado el {date} por {entry}.',
    moderationRestrictedCaseEntry: 'la entrada del {date}',
    moderationRestrictedCaseDeleted: 'una entrada eliminada desde entonces',
    moderationRestrictedNoCase: 'No hay ninguna decisión registrada para esta restricción.',
    moderationLift: 'Levantar la restricción',
    moderationLiftNoteLabel: 'Por qué la levantas (obligatorio)',
    moderationLiftHint:
      'Se guarda en el registro de moderación, solo para los administradores. A {username} se le indica que se restableció su opción de compartir en público; las entradas ocultadas por la moderación siguen ocultas.',
    moderationLiftNoteRequired: 'Escribe una nota que explique por qué.',
    moderationLifted: '{username} puede volver a compartir.',
    moderationLiftError: 'No se pudo levantar la restricción.',
    contactAppealNote:
      'Estás apelando una decisión de moderación. Indica de qué entrada o decisión se trata y por qué no estás de acuerdo: una persona lee cada apelación y responde por correo.',
  },
};
