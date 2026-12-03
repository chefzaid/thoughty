import type { Language } from './translations';

/**
 * Admin › App settings (the announcement, read-only maintenance, the limits), and the banners every signed-in writer
 * sees for the announcement and for read-only maintenance.
 */
export type AppSettingsTranslationKey =
  | 'maintenanceBannerTitle'
  | 'maintenanceBannerDetail'
  | 'announcementLabel_info'
  | 'announcementLabel_warning'
  | 'announcementDismiss'
  | 'appStatusLoadError'
  | 'announcementDismissError'
  | 'adminAppSettings'
  | 'adminAppSettingsIntro'
  | 'adminSettingsLoadError'
  | 'adminSettingsSaveError'
  | 'adminNoteLabel'
  | 'adminNoteHint'
  | 'adminAnnouncementHeading'
  | 'adminAnnouncementIntro'
  | 'adminAnnouncementNone'
  | 'adminAnnouncementPublished'
  | 'adminAnnouncementPublishedGone'
  | 'adminAnnouncementEnds'
  | 'adminAnnouncementEnded'
  | 'adminAnnouncementEn'
  | 'adminAnnouncementFr'
  | 'adminAnnouncementEs'
  | 'adminAnnouncementTextHint'
  | 'adminAnnouncementSeverity'
  | 'adminSeverity_info'
  | 'adminSeverity_warning'
  | 'adminAnnouncementEndsAt'
  | 'adminAnnouncementEndsAtHint'
  | 'adminAnnouncementPreview'
  | 'adminAnnouncementPreviewIn'
  | 'adminAnnouncementPreviewEmpty'
  | 'adminAnnouncementPublish'
  | 'adminAnnouncementPublishHint'
  | 'adminAnnouncementUnpublish'
  | 'adminAnnouncementNeedsText'
  | 'adminAnnouncementEndInPast'
  | 'adminAnnouncementPublishedNotice'
  | 'adminAnnouncementUnpublishedNotice'
  | 'adminMaintenanceHeading'
  | 'adminMaintenanceIntro'
  | 'adminMaintenanceStateOn'
  | 'adminMaintenanceStateOnGone'
  | 'adminMaintenanceStateOff'
  | 'adminMaintenanceMessage'
  | 'adminMaintenanceMessageHint'
  | 'adminMaintenanceTurnOn'
  | 'adminMaintenanceUpdate'
  | 'adminMaintenanceTurnOff'
  | 'adminMaintenanceOnNotice'
  | 'adminMaintenanceOffNotice'
  | 'adminLimitsHeading'
  | 'adminLimitsIntro'
  | 'adminLimit_uploadFileMb'
  | 'adminLimit_uploadVideoMb'
  | 'adminLimit_importArchiveMb'
  | 'adminLimit_pushDevices'
  | 'adminLimit_groupMembers'
  | 'adminLimit_sharedDiaryMembers'
  | 'adminLimit_diaryInvitesPerHour'
  | 'adminLimit_messageRequestsPerHour'
  | 'adminLimitUnit_megabytes'
  | 'adminLimitUnit_count'
  | 'adminLimitUnit_perHour'
  | 'adminLimitFacts'
  | 'adminLimitChangedBy'
  | 'adminLimitChangedByGone'
  | 'adminLimitValueLabel'
  | 'adminLimitSave'
  | 'adminLimitReset'
  | 'adminLimitOutOfBounds'
  | 'adminLimitSaved'
  | 'adminLimitResetNotice';

export const appSettingsTranslations: Record<Language, Record<AppSettingsTranslationKey, string>> = {
  en: {
    maintenanceBannerTitle: 'Thoughty is read-only for maintenance.',
    maintenanceBannerDetail: 'You can read everything, but nothing can be saved until it ends. What you are writing stays where it is.',
    announcementLabel_info: 'Announcement',
    announcementLabel_warning: 'Important',
    announcementDismiss: 'Dismiss this announcement',
    appStatusLoadError: 'Thoughty’s status could not be loaded.',
    announcementDismissError: 'The announcement could not be dismissed.',
    adminAppSettings: 'App settings',
    adminAppSettingsIntro: 'What every writer sees and may do across Thoughty. Each change is logged with your note and reaches every server within {seconds} seconds.',
    adminSettingsLoadError: 'The app settings could not be loaded.',
    adminSettingsSaveError: 'The change could not be saved. Try again.',
    adminNoteLabel: 'Note for the admin log (optional)',
    adminNoteHint: 'Only admins see it.',
    adminAnnouncementHeading: 'Announcement',
    adminAnnouncementIntro: 'A short message every signed-in writer sees at the top of the app until they dismiss it. Write it in English, French or Spanish, or in several: each writer reads their language, or the English when theirs is empty, else another language written.',
    adminAnnouncementNone: 'No announcement is published.',
    adminAnnouncementPublished: 'Published {date} by {admin}.',
    adminAnnouncementPublishedGone: 'Published {date}.',
    adminAnnouncementEnds: 'Shows until {date}.',
    adminAnnouncementEnded: 'Its end has passed: writers no longer see it.',
    adminAnnouncementEn: 'Text in English',
    adminAnnouncementFr: 'Text in French',
    adminAnnouncementEs: 'Text in Spanish',
    adminAnnouncementTextHint: 'Plain text, up to 500 characters. Line breaks are kept; nothing else is formatted.',
    adminAnnouncementSeverity: 'Kind',
    adminSeverity_info: 'Information',
    adminSeverity_warning: 'Warning',
    adminAnnouncementEndsAt: 'Stop showing it on (optional)',
    adminAnnouncementEndsAtHint: 'In your time zone. Leave it empty to show the announcement until you unpublish it.',
    adminAnnouncementPreview: 'Preview',
    adminAnnouncementPreviewIn: 'As a writer using Thoughty in {language} sees it',
    adminAnnouncementPreviewEmpty: 'Write the announcement to see it here.',
    adminAnnouncementPublish: 'Publish',
    adminAnnouncementPublishHint: 'Publishing replaces the announcement shown now, and shows it again to writers who dismissed that one.',
    adminAnnouncementUnpublish: 'Unpublish',
    adminAnnouncementNeedsText: 'Write the announcement in English, French or Spanish.',
    adminAnnouncementEndInPast: 'Choose an end in the future.',
    adminAnnouncementPublishedNotice: 'The announcement is published.',
    adminAnnouncementUnpublishedNotice: 'The announcement is unpublished.',
    adminMaintenanceHeading: 'Read-only maintenance',
    adminMaintenanceIntro: 'While it is on, writers can sign in and read, but every save is refused, and the background emails and reminders wait. Turn it on during a database migration.',
    adminMaintenanceStateOn: 'On since {date}, turned on by {admin}.',
    adminMaintenanceStateOnGone: 'On since {date}.',
    adminMaintenanceStateOff: 'Off: writers save as usual.',
    adminMaintenanceMessage: 'Message to writers (optional)',
    adminMaintenanceMessageHint: 'Shown as written under the app’s own words, for example when it should end. Plain text, up to 500 characters.',
    adminMaintenanceTurnOn: 'Make Thoughty read-only',
    adminMaintenanceUpdate: 'Update the message',
    adminMaintenanceTurnOff: 'Turn read-only off',
    adminMaintenanceOnNotice: 'Thoughty is read-only. Every server applies it within {seconds} seconds.',
    adminMaintenanceOffNotice: 'Thoughty is writable again.',
    adminLimitsHeading: 'Limits',
    adminLimitsIntro: 'Each limit applies to new actions only: lowering one never deletes or hides what writers already have.',
    adminLimit_uploadFileMb: 'Largest file (images, audio, PDF, text)',
    adminLimit_uploadVideoMb: 'Largest video',
    adminLimit_importArchiveMb: 'Largest Markdown archive (ZIP) to import',
    adminLimit_pushDevices: 'Devices with the writing reminder, per writer',
    adminLimit_groupMembers: 'Writers in a group conversation, its creator included',
    adminLimit_sharedDiaryMembers: 'Writers in a shared diary, its owner and invites included',
    adminLimit_diaryInvitesPerHour: 'Shared diary invites a writer may send in an hour',
    adminLimit_messageRequestsPerHour: 'Message requests a writer may send in an hour',
    adminLimitUnit_megabytes: '{value} MB',
    adminLimitUnit_count: '{value}',
    adminLimitUnit_perHour: '{value} an hour',
    adminLimitFacts: 'In effect: {value}. Default: {default}. Allowed: {min} to {max}.',
    adminLimitChangedBy: 'Set {date} by {admin}.',
    adminLimitChangedByGone: 'Set {date}.',
    adminLimitValueLabel: 'New value for “{limit}”',
    adminLimitSave: 'Save',
    adminLimitReset: 'Reset to default',
    adminLimitOutOfBounds: 'Enter a whole number from {min} to {max}.',
    adminLimitSaved: '“{limit}” is now {value}.',
    adminLimitResetNotice: '“{limit}” is back to its default, {value}.',
  },
  fr: {
    maintenanceBannerTitle: 'Thoughty est en lecture seule pour maintenance.',
    maintenanceBannerDetail: 'Vous pouvez tout lire, mais rien ne peut être enregistré jusqu’à la fin. Ce que vous écrivez reste où il est.',
    announcementLabel_info: 'Annonce',
    announcementLabel_warning: 'Important',
    announcementDismiss: 'Masquer cette annonce',
    appStatusLoadError: 'L’état de Thoughty n’a pas pu être chargé.',
    announcementDismissError: 'L’annonce n’a pas pu être masquée.',
    adminAppSettings: 'Réglages de l’app',
    adminAppSettingsIntro: 'Ce que chaque auteur voit et peut faire dans Thoughty. Chaque changement est consigné avec votre note et atteint tous les serveurs en {seconds} secondes au plus.',
    adminSettingsLoadError: 'Les réglages de l’app n’ont pas pu être chargés.',
    adminSettingsSaveError: 'Le changement n’a pas pu être enregistré. Réessayez.',
    adminNoteLabel: 'Note pour le journal des admins (facultative)',
    adminNoteHint: 'Seuls les admins la voient.',
    adminAnnouncementHeading: 'Annonce',
    adminAnnouncementIntro: 'Un court message que chaque auteur connecté voit en haut de l’app jusqu’à ce qu’il le masque. Écrivez-le en anglais, en français ou en espagnol, ou dans plusieurs : chacun le lit dans sa langue, ou en anglais quand la sienne est vide, sinon dans une autre langue écrite.',
    adminAnnouncementNone: 'Aucune annonce n’est publiée.',
    adminAnnouncementPublished: 'Publiée le {date} par {admin}.',
    adminAnnouncementPublishedGone: 'Publiée le {date}.',
    adminAnnouncementEnds: 'Affichée jusqu’au {date}.',
    adminAnnouncementEnded: 'Sa fin est passée : les auteurs ne la voient plus.',
    adminAnnouncementEn: 'Texte en anglais',
    adminAnnouncementFr: 'Texte en français',
    adminAnnouncementEs: 'Texte en espagnol',
    adminAnnouncementTextHint: 'Texte brut, 500 caractères au plus. Les retours à la ligne sont gardés ; rien d’autre n’est mis en forme.',
    adminAnnouncementSeverity: 'Type',
    adminSeverity_info: 'Information',
    adminSeverity_warning: 'Avertissement',
    adminAnnouncementEndsAt: 'Cesser de l’afficher le (facultatif)',
    adminAnnouncementEndsAtHint: 'Dans votre fuseau horaire. Laissez vide pour l’afficher jusqu’à ce que vous la retiriez.',
    adminAnnouncementPreview: 'Aperçu',
    adminAnnouncementPreviewIn: 'Telle que la voit un auteur qui utilise Thoughty en {language}',
    adminAnnouncementPreviewEmpty: 'Écrivez l’annonce pour la voir ici.',
    adminAnnouncementPublish: 'Publier',
    adminAnnouncementPublishHint: 'Publier remplace l’annonce affichée et la montre de nouveau aux auteurs qui avaient masqué la précédente.',
    adminAnnouncementUnpublish: 'Retirer',
    adminAnnouncementNeedsText: 'Écrivez l’annonce en anglais, en français ou en espagnol.',
    adminAnnouncementEndInPast: 'Choisissez une fin dans le futur.',
    adminAnnouncementPublishedNotice: 'L’annonce est publiée.',
    adminAnnouncementUnpublishedNotice: 'L’annonce est retirée.',
    adminMaintenanceHeading: 'Maintenance en lecture seule',
    adminMaintenanceIntro: 'Tant qu’elle est active, les auteurs peuvent se connecter et lire, mais chaque enregistrement est refusé, et les e-mails et rappels en arrière-plan attendent. Activez-la pendant une migration de la base de données.',
    adminMaintenanceStateOn: 'Active depuis le {date}, activée par {admin}.',
    adminMaintenanceStateOnGone: 'Active depuis le {date}.',
    adminMaintenanceStateOff: 'Inactive : les auteurs enregistrent comme d’habitude.',
    adminMaintenanceMessage: 'Message aux auteurs (facultatif)',
    adminMaintenanceMessageHint: 'Affiché tel quel sous les mots de l’app, par exemple l’heure de fin prévue. Texte brut, 500 caractères au plus.',
    adminMaintenanceTurnOn: 'Passer Thoughty en lecture seule',
    adminMaintenanceUpdate: 'Modifier le message',
    adminMaintenanceTurnOff: 'Désactiver la lecture seule',
    adminMaintenanceOnNotice: 'Thoughty est en lecture seule. Chaque serveur l’applique en {seconds} secondes au plus.',
    adminMaintenanceOffNotice: 'Thoughty accepte de nouveau les enregistrements.',
    adminLimitsHeading: 'Limites',
    adminLimitsIntro: 'Chaque limite s’applique aux nouvelles actions seulement : en baisser une ne supprime ni ne cache rien de ce que les auteurs ont déjà.',
    adminLimit_uploadFileMb: 'Fichier le plus lourd (images, audio, PDF, texte)',
    adminLimit_uploadVideoMb: 'Vidéo la plus lourde',
    adminLimit_importArchiveMb: 'Archive Markdown (ZIP) la plus lourde à importer',
    adminLimit_pushDevices: 'Appareils avec le rappel d’écriture, par auteur',
    adminLimit_groupMembers: 'Auteurs dans une conversation de groupe, son créateur compris',
    adminLimit_sharedDiaryMembers: 'Auteurs dans un journal partagé, son propriétaire et les invitations compris',
    adminLimit_diaryInvitesPerHour: 'Invitations à un journal partagé qu’un auteur peut envoyer en une heure',
    adminLimit_messageRequestsPerHour: 'Demandes de message qu’un auteur peut envoyer en une heure',
    adminLimitUnit_megabytes: '{value} Mo',
    adminLimitUnit_count: '{value}',
    adminLimitUnit_perHour: '{value} par heure',
    adminLimitFacts: 'En vigueur : {value}. Par défaut : {default}. Permis : de {min} à {max}.',
    adminLimitChangedBy: 'Réglée le {date} par {admin}.',
    adminLimitChangedByGone: 'Réglée le {date}.',
    adminLimitValueLabel: 'Nouvelle valeur pour « {limit} »',
    adminLimitSave: 'Enregistrer',
    adminLimitReset: 'Revenir à la valeur par défaut',
    adminLimitOutOfBounds: 'Saisissez un nombre entier de {min} à {max}.',
    adminLimitSaved: '« {limit} » vaut maintenant {value}.',
    adminLimitResetNotice: '« {limit} » est revenue à sa valeur par défaut, {value}.',
  },
  es: {
    maintenanceBannerTitle: 'Thoughty está en solo lectura por mantenimiento.',
    maintenanceBannerDetail:
      'Puedes leerlo todo, pero no se puede guardar nada hasta que termine. Lo que estás escribiendo se queda donde está.',
    announcementLabel_info: 'Anuncio',
    announcementLabel_warning: 'Importante',
    announcementDismiss: 'Descartar este anuncio',
    appStatusLoadError: 'No se pudo cargar el estado de Thoughty.',
    announcementDismissError: 'No se pudo descartar el anuncio.',
    adminAppSettings: 'Configuración de la aplicación',
    adminAppSettingsIntro:
      'Lo que todos los escritores ven y pueden hacer en Thoughty. Cada cambio queda registrado con tu nota y llega a todos los servidores en {seconds} segundos.',
    adminSettingsLoadError: 'No se pudo cargar la configuración de la aplicación.',
    adminSettingsSaveError: 'No se pudo guardar el cambio. Vuelve a intentarlo.',
    adminNoteLabel: 'Nota para el registro de administración (opcional)',
    adminNoteHint: 'Solo la ven los administradores.',
    adminAnnouncementHeading: 'Anuncio',
    adminAnnouncementIntro:
      'Un mensaje breve que todos los escritores con sesión iniciada ven en la parte superior de la aplicación hasta que lo descartan. Escríbelo en inglés, en francés o en español, o en varios: cada escritor lo lee en su idioma, o en inglés cuando el suyo está vacío, si no en otro idioma escrito.',
    adminAnnouncementNone: 'No hay ningún anuncio publicado.',
    adminAnnouncementPublished: 'Publicado el {date} por {admin}.',
    adminAnnouncementPublishedGone: 'Publicado el {date}.',
    adminAnnouncementEnds: 'Se muestra hasta el {date}.',
    adminAnnouncementEnded: 'Su fin ya pasó: los escritores ya no lo ven.',
    adminAnnouncementEn: 'Texto en inglés',
    adminAnnouncementFr: 'Texto en francés',
    adminAnnouncementEs: 'Texto en español',
    adminAnnouncementTextHint:
      'Texto sin formato, hasta 500 caracteres. Se conservan los saltos de línea; no se aplica ningún otro formato.',
    adminAnnouncementSeverity: 'Tipo',
    adminSeverity_info: 'Información',
    adminSeverity_warning: 'Advertencia',
    adminAnnouncementEndsAt: 'Dejar de mostrarlo el (opcional)',
    adminAnnouncementEndsAtHint: 'En tu zona horaria. Déjalo vacío para mostrar el anuncio hasta que lo retires.',
    adminAnnouncementPreview: 'Vista previa',
    adminAnnouncementPreviewIn: 'Tal como lo ve un escritor que usa Thoughty en {language}',
    adminAnnouncementPreviewEmpty: 'Escribe el anuncio para verlo aquí.',
    adminAnnouncementPublish: 'Publicar',
    adminAnnouncementPublishHint:
      'Al publicar se reemplaza el anuncio que se muestra ahora, y se vuelve a mostrar a los escritores que descartaron ese.',
    adminAnnouncementUnpublish: 'Retirar',
    adminAnnouncementNeedsText: 'Escribe el anuncio en inglés, en francés o en español.',
    adminAnnouncementEndInPast: 'Elige un fin en el futuro.',
    adminAnnouncementPublishedNotice: 'El anuncio está publicado.',
    adminAnnouncementUnpublishedNotice: 'El anuncio se retiró.',
    adminMaintenanceHeading: 'Mantenimiento de solo lectura',
    adminMaintenanceIntro:
      'Mientras está activado, los escritores pueden iniciar sesión y leer, pero se rechaza todo guardado, y los correos y recordatorios en segundo plano esperan. Actívalo durante una migración de la base de datos.',
    adminMaintenanceStateOn: 'Activado desde el {date}, por {admin}.',
    adminMaintenanceStateOnGone: 'Activado desde el {date}.',
    adminMaintenanceStateOff: 'Desactivado: los escritores guardan como siempre.',
    adminMaintenanceMessage: 'Mensaje para los escritores (opcional)',
    adminMaintenanceMessageHint:
      'Se muestra tal cual, debajo del texto de la aplicación; por ejemplo, cuándo debería terminar. Texto sin formato, hasta 500 caracteres.',
    adminMaintenanceTurnOn: 'Poner Thoughty en solo lectura',
    adminMaintenanceUpdate: 'Actualizar el mensaje',
    adminMaintenanceTurnOff: 'Quitar el modo de solo lectura',
    adminMaintenanceOnNotice: 'Thoughty está en solo lectura. Todos los servidores lo aplican en {seconds} segundos.',
    adminMaintenanceOffNotice: 'Thoughty vuelve a admitir cambios.',
    adminLimitsHeading: 'Límites',
    adminLimitsIntro:
      'Cada límite se aplica solo a las acciones nuevas: bajar uno nunca elimina ni oculta lo que los escritores ya tienen.',
    adminLimit_uploadFileMb: 'Archivo más grande (imágenes, audio, PDF, texto)',
    adminLimit_uploadVideoMb: 'Video más grande',
    adminLimit_importArchiveMb: 'Archivo Markdown (ZIP) más grande para importar',
    adminLimit_pushDevices: 'Dispositivos con el recordatorio de escritura, por escritor',
    adminLimit_groupMembers: 'Escritores en una conversación de grupo, su creador incluido',
    adminLimit_sharedDiaryMembers: 'Escritores en un diario compartido, su propietario e invitaciones incluidos',
    adminLimit_diaryInvitesPerHour: 'Invitaciones a diarios compartidos que un escritor puede enviar en una hora',
    adminLimit_messageRequestsPerHour: 'Solicitudes de mensaje que un escritor puede enviar en una hora',
    adminLimitUnit_megabytes: '{value} MB',
    adminLimitUnit_count: '{value}',
    adminLimitUnit_perHour: '{value} por hora',
    adminLimitFacts: 'En vigor: {value}. Predeterminado: {default}. Permitido: de {min} a {max}.',
    adminLimitChangedBy: 'Establecido el {date} por {admin}.',
    adminLimitChangedByGone: 'Establecido el {date}.',
    adminLimitValueLabel: 'Nuevo valor para «{limit}»',
    adminLimitSave: 'Guardar',
    adminLimitReset: 'Restablecer el valor predeterminado',
    adminLimitOutOfBounds: 'Escribe un número entero de {min} a {max}.',
    adminLimitSaved: '«{limit}» ahora es {value}.',
    adminLimitResetNotice: '«{limit}» vuelve a su valor predeterminado, {value}.',
  },
};
