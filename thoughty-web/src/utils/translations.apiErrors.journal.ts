import type { Language } from './translations';
import type { ApiErrorTranslationKey } from './translations.apiErrors';

/** The API error codes of the journal: entries, diaries, tags, locks, templates, saved searches, links and tokens, life eras, calendars, people and attachments. */
export type JournalApiErrorTranslationKey = Extract<
  ApiErrorTranslationKey,
  | 'apiError_ENTRY_NOT_FOUND'
  | 'apiError_ENTRIES_NOT_FOUND'
  | 'apiError_ENTRY_PIN_LIMIT_REACHED'
  | 'apiError_ENTRY_REVISION_NOT_FOUND'
  | 'apiError_ENTRY_TASKS_MARKDOWN_ONLY'
  | 'apiError_ENTRY_TASK_CHANGED'
  | 'apiError_ENTRY_TASK_STALE'
  | 'apiError_ENTRY_SEALED'
  | 'apiError_ENTRY_NOT_SEALED'
  | 'apiError_ENTRY_RANDOM_NO_MATCH'
  | 'apiError_ENTRY_READER_NO_MATCH'
  | 'apiError_ENTRY_CHAT_NO_MATCH'
  | 'apiError_ENTRY_READER_NOT_FOUND'
  | 'apiError_TIME_CAPSULE_DATE_INVALID'
  | 'apiError_REREAD_DATE_INVALID'
  | 'apiError_TAG_RENAME_SAME_NAME'
  | 'apiError_TAG_NOT_FOUND'
  | 'apiError_RECYCLE_BIN_ENTRIES_NOT_FOUND'
  | 'apiError_CONTENT_LOCKED'
  | 'apiError_CONTENT_LOCKED_PRIVATE'
  | 'apiError_CONTENT_PIN_NOT_SET'
  | 'apiError_CONTENT_PIN_INCORRECT'
  | 'apiError_CONTENT_PIN_BLOCKED'
  | 'apiError_CONTENT_PIN_PROOF_REQUIRED'
  | 'apiError_DIARY_NOT_FOUND'
  | 'apiError_DIARY_NAME_TAKEN'
  | 'apiError_DIARY_DEFAULT_NOT_DELETABLE'
  | 'apiError_DIARY_AI_OFF'
  | 'apiError_DIARY_AI_CONSENT_REQUIRED'
  | 'apiError_DIARY_AI_LOCAL'
  | 'apiError_SETTINGS_RESERVED'
  | 'apiError_ENTRY_TEMPLATES_INVALID'
  | 'apiError_ENTRY_TEMPLATE_NAME_TOO_LONG'
  | 'apiError_SAVED_SEARCH_NOT_FOUND'
  | 'apiError_SAVED_SEARCH_NAME_TAKEN'
  | 'apiError_SAVED_SEARCH_LIMIT_REACHED'
  | 'apiError_COMPOSER_DRAFT_CONFLICT'
  | 'apiError_SHARE_LINK_NOT_FOUND'
  | 'apiError_SHARE_LINK_LIMIT_REACHED'
  | 'apiError_SHARE_LINK_EXPIRY_INVALID'
  | 'apiError_ACCESS_TOKEN_NOT_FOUND'
  | 'apiError_ACCESS_TOKEN_LIMIT_REACHED'
  | 'apiError_ACCESS_TOKEN_INVALID'
  | 'apiError_ACCESS_TOKEN_SCOPE_MISSING'
  | 'apiError_LIFE_ERA_NOT_FOUND'
  | 'apiError_LIFE_ERA_NAME_TAKEN'
  | 'apiError_LIFE_ERA_LIMIT_REACHED'
  | 'apiError_LIFE_ERA_DATES_INVALID'
  | 'apiError_CALENDAR_FILE_INVALID'
  | 'apiError_CALENDAR_EVENT_LIMIT_REACHED'
  | 'apiError_PERSON_NOT_FOUND'
  | 'apiError_PERSON_MERGE_SAME'
  | 'apiError_PERSON_DATE_INVALID'
  | 'apiError_PERSON_DATE_YEAR_INVALID'
  | 'apiError_PERSON_DATE_IN_FUTURE'
  | 'apiError_PERSON_DATE_BIRTHDAY_TWICE'
  | 'apiError_PERSON_CONTACT_IN_FUTURE'
  | 'apiError_ATTACHMENT_NOT_FOUND'
  | 'apiError_ATTACHMENT_FILE_NOT_FOUND'
  | 'apiError_ATTACHMENT_FILE_MISSING'
  | 'apiError_ATTACHMENT_TYPE_NOT_ALLOWED'
  | 'apiError_ATTACHMENT_TOO_LARGE'
  | 'apiError_ATTACHMENT_CONTENT_MISMATCH'
  | 'apiError_ATTACHMENT_NOT_VIDEO'
  | 'apiError_ATTACHMENT_RANGE_NOT_SATISFIABLE'
  | 'apiError_ATTACHMENT_EXPORT_TOO_LARGE'
  | 'apiError_ATTACHMENT_NOT_AUDIO'
  | 'apiError_TRANSCRIPTION_FAILED'
  | 'apiError_TRANSCRIPT_LOCAL_DIARY_ONLY'
  | 'apiError_TRANSCRIPT_TOO_LONG'
  | 'apiError_DIARY_DELETE_CHOICE_REQUIRED'
>;

export const journalApiErrorsTranslations: Record<Language, Record<JournalApiErrorTranslationKey, string>> = {
  en: {
    apiError_ENTRY_NOT_FOUND: 'This entry could not be found.',
    apiError_ENTRIES_NOT_FOUND: 'None of these entries could be found.',
    apiError_ENTRY_PIN_LIMIT_REACHED: 'You have reached the limit of pinned entries. Unpin one first.',
    apiError_ENTRY_REVISION_NOT_FOUND: 'This revision could not be found.',
    apiError_ENTRY_TASKS_MARKDOWN_ONLY: 'Only Markdown entries have task lists.',
    apiError_ENTRY_TASK_CHANGED: 'That line is no longer a task. Reload the entry and try again.',
    apiError_ENTRY_TASK_STALE:
      'That task changed in its entry since the list was loaded. The list is up to date again: check it and try once more.',
    apiError_ENTRY_SEALED: 'This entry is sealed as a time capsule until it opens. Open it early to change it.',
    apiError_ENTRY_NOT_SEALED: 'This entry is not sealed.',
    apiError_ENTRY_RANDOM_NO_MATCH: 'No entry matches these filters, so there is nothing to pick from.',
    apiError_ENTRY_READER_NO_MATCH: 'No entry matches these filters, so there is nothing to read.',
    apiError_ENTRY_CHAT_NO_MATCH: 'No entry matches these filters and dates, so there is nothing to discuss.',
    apiError_ENTRY_READER_NOT_FOUND: 'This entry is not among the entries being read any more.',
    apiError_TIME_CAPSULE_DATE_INVALID: 'Choose an opening date from tomorrow up to 50 years ahead.',
    apiError_REREAD_DATE_INVALID: 'Choose a day to reread it from tomorrow up to 50 years ahead.',
    apiError_TAG_RENAME_SAME_NAME: 'The new tag name must be different.',
    apiError_TAG_NOT_FOUND: 'No entries have this tag.',
    apiError_RECYCLE_BIN_ENTRIES_NOT_FOUND: 'These entries are no longer in the recycle bin.',
    apiError_CONTENT_LOCKED: 'This is locked. Unblur it with your PIN to see it.',
    apiError_CONTENT_LOCKED_PRIVATE: 'Locked diaries and entries stay private. Remove the lock first.',
    apiError_CONTENT_PIN_NOT_SET: 'Set a PIN in your profile first.',
    apiError_CONTENT_PIN_INCORRECT: 'Wrong PIN.',
    apiError_CONTENT_PIN_BLOCKED: 'Too many wrong PINs. Wait a moment, then try again.',
    apiError_CONTENT_PIN_PROOF_REQUIRED: 'Enter your current PIN or your account password.',
    apiError_DIARY_NOT_FOUND: 'This diary could not be found.',
    apiError_DIARY_NAME_TAKEN: 'A diary with this name already exists.',
    apiError_DIARY_DEFAULT_NOT_DELETABLE: 'The default diary cannot be deleted.',
    apiError_DIARY_AI_OFF: 'AI is off in this diary. Turn it on in Manage Diaries to use AI here.',
    apiError_DIARY_AI_CONSENT_REQUIRED:
      'This diary asks before each AI request. Try again to see what would be sent and confirm it.',
    apiError_DIARY_AI_LOCAL:
      'This diary uses only your own AI model, so Thoughty does not send its text to its AI provider. Reload the page to use your model.',
    apiError_SETTINGS_RESERVED: 'Some of these settings cannot be changed here.',
    apiError_ENTRY_TEMPLATES_INVALID: 'Your templates could not be read. Reload the page and try again.',
    apiError_ENTRY_TEMPLATE_NAME_TOO_LONG: 'A template name can be up to 100 characters.',
    apiError_SAVED_SEARCH_NOT_FOUND: 'This saved search no longer exists.',
    apiError_SAVED_SEARCH_NAME_TAKEN: 'You already have a saved search with this name.',
    apiError_SAVED_SEARCH_LIMIT_REACHED: 'You have reached the limit of saved searches. Delete one first.',
    apiError_COMPOSER_DRAFT_CONFLICT: 'This draft was changed on another device.',
    apiError_SHARE_LINK_NOT_FOUND: 'This link no longer exists.',
    apiError_SHARE_LINK_LIMIT_REACHED: 'You have reached the limit of active share links. Revoke one first.',
    apiError_SHARE_LINK_EXPIRY_INVALID: 'Choose an expiry from one hour up to a year ahead.',
    apiError_ACCESS_TOKEN_NOT_FOUND: 'This access token no longer exists.',
    apiError_ACCESS_TOKEN_LIMIT_REACHED: 'You have reached the limit of access tokens. Revoke one first.',
    apiError_ACCESS_TOKEN_INVALID: 'The access token is missing, unknown, revoked or expired.',
    apiError_ACCESS_TOKEN_SCOPE_MISSING: 'This access token does not allow that.',
    apiError_LIFE_ERA_NOT_FOUND: 'This life era no longer exists.',
    apiError_LIFE_ERA_NAME_TAKEN: 'You already have a life era with this name.',
    apiError_LIFE_ERA_LIMIT_REACHED: 'You have reached the limit of life eras. Delete one first.',
    apiError_LIFE_ERA_DATES_INVALID: 'A life era cannot end before it starts.',
    apiError_CALENDAR_FILE_INVALID: 'This file is not a calendar. Choose an .ics file exported from your calendar app.',
    apiError_CALENDAR_EVENT_LIMIT_REACHED:
      'This would pass the limit of 10,000 imported events. Remove the imported events first.',
    apiError_PERSON_NOT_FOUND: 'This person no longer exists.',
    apiError_PERSON_MERGE_SAME: 'Choose another person to merge.',
    apiError_PERSON_DATE_INVALID: 'This day does not exist in that month (29 February only in a leap year).',
    apiError_PERSON_DATE_YEAR_INVALID: 'Write the year with four digits, from 1000.',
    apiError_PERSON_DATE_IN_FUTURE: 'With its year, the date cannot be in the future.',
    apiError_PERSON_DATE_BIRTHDAY_TWICE: 'A person has only one birthday: make the other date an anniversary.',
    apiError_PERSON_CONTACT_IN_FUTURE: 'The last contact cannot be after today.',
    apiError_ATTACHMENT_NOT_FOUND: 'This attachment could not be found.',
    apiError_ATTACHMENT_FILE_NOT_FOUND: 'This file could not be found.',
    apiError_ATTACHMENT_FILE_MISSING: 'Choose a file to upload.',
    apiError_ATTACHMENT_TYPE_NOT_ALLOWED: 'This type of file cannot be attached.',
    apiError_ATTACHMENT_TOO_LARGE: 'This file is larger than the upload limit.',
    apiError_ATTACHMENT_CONTENT_MISMATCH: 'This file’s content does not match its type.',
    apiError_ATTACHMENT_NOT_VIDEO: 'Only a video can have a poster frame.',
    apiError_ATTACHMENT_RANGE_NOT_SATISFIABLE: 'That part of the file does not exist.',
    apiError_ATTACHMENT_EXPORT_TOO_LARGE: 'An attachment is too large to include.',
    apiError_ATTACHMENT_NOT_AUDIO: 'Only audio recordings can be transcribed.',
    apiError_TRANSCRIPTION_FAILED: 'The recording could not be transcribed. Try again later.',
    apiError_TRANSCRIPT_LOCAL_DIARY_ONLY:
      'Only a recording in a diary set to your own model keeps a transcript made by it. Reload the page to see this diary’s AI setting.',
    apiError_TRANSCRIPT_TOO_LONG:
      'This transcript is longer than Thoughty keeps (50,000 characters). Transcribe a shorter recording.',
    apiError_DIARY_DELETE_CHOICE_REQUIRED: 'Choose what happens to your entries in this diary before deleting it.',
  },
  fr: {
    apiError_ENTRY_NOT_FOUND: 'Cette entrée est introuvable.',
    apiError_ENTRIES_NOT_FOUND: 'Aucune de ces entrées n’a été trouvée.',
    apiError_ENTRY_PIN_LIMIT_REACHED: 'Vous avez atteint la limite d’entrées épinglées. Désépinglez-en une d’abord.',
    apiError_ENTRY_REVISION_NOT_FOUND: 'Cette révision est introuvable.',
    apiError_ENTRY_TASKS_MARKDOWN_ONLY: 'Seules les entrées Markdown ont des listes de tâches.',
    apiError_ENTRY_TASK_CHANGED: 'Cette ligne n’est plus une tâche. Rechargez l’entrée et réessayez.',
    apiError_ENTRY_TASK_STALE:
      'Cette tâche a changé dans son entrée depuis le chargement de la liste. La liste est à jour : vérifiez-la et réessayez.',
    apiError_ENTRY_SEALED:
      'Cette entrée est scellée comme capsule temporelle jusqu’à son ouverture. Ouvrez-la plus tôt pour la modifier.',
    apiError_ENTRY_NOT_SEALED: 'Cette entrée n’est pas scellée.',
    apiError_ENTRY_RANDOM_NO_MATCH: 'Aucune entrée ne correspond à ces filtres : il n’y a rien à tirer au sort.',
    apiError_ENTRY_READER_NO_MATCH: 'Aucune entrée ne correspond à ces filtres : il n’y a rien à lire.',
    apiError_ENTRY_CHAT_NO_MATCH:
      'Aucune entrée ne correspond à ces filtres et à ces dates : il n’y a rien à discuter.',
    apiError_ENTRY_READER_NOT_FOUND: 'Cette entrée ne fait plus partie des entrées lues.',
    apiError_TIME_CAPSULE_DATE_INVALID: 'Choisissez une date d’ouverture entre demain et dans 50 ans.',
    apiError_REREAD_DATE_INVALID: 'Choisissez un jour de relecture entre demain et dans 50 ans.',
    apiError_TAG_RENAME_SAME_NAME: 'Le nouveau nom du tag doit être différent.',
    apiError_TAG_NOT_FOUND: 'Aucune entrée n’a ce tag.',
    apiError_RECYCLE_BIN_ENTRIES_NOT_FOUND: 'Ces entrées ne sont plus dans la corbeille.',
    apiError_CONTENT_LOCKED: 'Ce contenu est verrouillé. Défloutez-le avec votre code pour le voir.',
    apiError_CONTENT_LOCKED_PRIVATE: 'Les journaux et entrées verrouillés restent privés. Retirez d’abord le verrou.',
    apiError_CONTENT_PIN_NOT_SET: 'Choisissez d’abord un code dans votre profil.',
    apiError_CONTENT_PIN_INCORRECT: 'Code incorrect.',
    apiError_CONTENT_PIN_BLOCKED: 'Trop de codes incorrects. Patientez un moment, puis réessayez.',
    apiError_CONTENT_PIN_PROOF_REQUIRED: 'Saisissez votre code actuel ou le mot de passe de votre compte.',
    apiError_DIARY_NOT_FOUND: 'Ce journal est introuvable.',
    apiError_DIARY_NAME_TAKEN: 'Un journal portant ce nom existe déjà.',
    apiError_DIARY_DEFAULT_NOT_DELETABLE: 'Le journal par défaut ne peut pas être supprimé.',
    apiError_DIARY_AI_OFF:
      'L\'IA est désactivée dans ce journal. Activez-la dans Gérer les journaux pour l\'utiliser ici.',
    apiError_DIARY_AI_CONSENT_REQUIRED:
      'Ce journal demande avant chaque requête d\'IA. Réessayez pour voir ce qui serait envoyé et le confirmer.',
    apiError_DIARY_AI_LOCAL:
      'Ce journal n\'utilise que votre propre modèle d\'IA : Thoughty n\'envoie donc pas son texte à son fournisseur d\'IA. Rechargez la page pour utiliser votre modèle.',
    apiError_SETTINGS_RESERVED: 'Certains de ces réglages ne peuvent pas être modifiés ici.',
    apiError_ENTRY_TEMPLATES_INVALID: 'Vos modèles n\'ont pas pu être lus. Rechargez la page et réessayez.',
    apiError_ENTRY_TEMPLATE_NAME_TOO_LONG: 'Le nom d\'un modèle peut compter jusqu\'à 100 caractères.',
    apiError_SAVED_SEARCH_NOT_FOUND: 'Cette recherche enregistrée n’existe plus.',
    apiError_SAVED_SEARCH_NAME_TAKEN: 'Vous avez déjà une recherche enregistrée portant ce nom.',
    apiError_SAVED_SEARCH_LIMIT_REACHED:
      'Vous avez atteint la limite de recherches enregistrées. Supprimez-en une d’abord.',
    apiError_COMPOSER_DRAFT_CONFLICT: 'Ce brouillon a été modifié sur un autre appareil.',
    apiError_SHARE_LINK_NOT_FOUND: 'Ce lien n’existe plus.',
    apiError_SHARE_LINK_LIMIT_REACHED:
      'Vous avez atteint la limite de liens de partage actifs. Révoquez-en un d’abord.',
    apiError_SHARE_LINK_EXPIRY_INVALID: 'Choisissez une expiration entre une heure et un an à partir de maintenant.',
    apiError_ACCESS_TOKEN_NOT_FOUND: 'Ce jeton d’accès n’existe plus.',
    apiError_ACCESS_TOKEN_LIMIT_REACHED: 'Vous avez atteint la limite de jetons d’accès. Révoquez-en un d’abord.',
    apiError_ACCESS_TOKEN_INVALID: 'Le jeton d’accès est absent, inconnu, révoqué ou expiré.',
    apiError_ACCESS_TOKEN_SCOPE_MISSING: 'Ce jeton d’accès ne permet pas cela.',
    apiError_LIFE_ERA_NOT_FOUND: 'Cette période de vie n’existe plus.',
    apiError_LIFE_ERA_NAME_TAKEN: 'Vous avez déjà une période de vie portant ce nom.',
    apiError_LIFE_ERA_LIMIT_REACHED: 'Vous avez atteint la limite de périodes de vie. Supprimez-en une d’abord.',
    apiError_LIFE_ERA_DATES_INVALID: 'Une période de vie ne peut pas se terminer avant de commencer.',
    apiError_CALENDAR_FILE_INVALID:
      'Ce fichier n’est pas un calendrier. Choisissez un fichier .ics exporté depuis votre application d’agenda.',
    apiError_CALENDAR_EVENT_LIMIT_REACHED:
      'Cela dépasserait la limite de 10 000 événements importés. Retirez d’abord les événements importés.',
    apiError_PERSON_NOT_FOUND: 'Cette personne n’existe plus.',
    apiError_PERSON_MERGE_SAME: 'Choisissez une autre personne à fusionner.',
    apiError_PERSON_DATE_INVALID: 'Ce jour n’existe pas dans ce mois (le 29 février seulement les années bissextiles).',
    apiError_PERSON_DATE_YEAR_INVALID: 'Écrivez l’année avec quatre chiffres, à partir de 1000.',
    apiError_PERSON_DATE_IN_FUTURE: 'Avec son année, la date ne peut pas être dans le futur.',
    apiError_PERSON_DATE_BIRTHDAY_TWICE:
      'Une personne n’a qu’un anniversaire : faites de l’autre date une date anniversaire.',
    apiError_PERSON_CONTACT_IN_FUTURE: 'Le dernier contact ne peut pas être après aujourd’hui.',
    apiError_ATTACHMENT_NOT_FOUND: 'Cette pièce jointe est introuvable.',
    apiError_ATTACHMENT_FILE_NOT_FOUND: 'Ce fichier est introuvable.',
    apiError_ATTACHMENT_FILE_MISSING: 'Choisissez un fichier à envoyer.',
    apiError_ATTACHMENT_TYPE_NOT_ALLOWED: 'Ce type de fichier ne peut pas être joint.',
    apiError_ATTACHMENT_TOO_LARGE: 'Ce fichier dépasse la taille maximale autorisée.',
    apiError_ATTACHMENT_CONTENT_MISMATCH: 'Le contenu de ce fichier ne correspond pas à son type.',
    apiError_ATTACHMENT_NOT_VIDEO: 'Seule une vidéo peut avoir une image d’aperçu.',
    apiError_ATTACHMENT_RANGE_NOT_SATISFIABLE: 'Cette partie du fichier n’existe pas.',
    apiError_ATTACHMENT_EXPORT_TOO_LARGE: 'Une pièce jointe est trop volumineuse pour être incluse.',
    apiError_ATTACHMENT_NOT_AUDIO: 'Seuls les enregistrements audio peuvent être transcrits.',
    apiError_TRANSCRIPTION_FAILED: 'L’enregistrement n’a pas pu être transcrit. Réessayez plus tard.',
    apiError_TRANSCRIPT_LOCAL_DIARY_ONLY:
      'Seul un enregistrement d’un journal réglé sur votre propre modèle garde une transcription faite par celui-ci. Rechargez la page pour voir le réglage d’IA de ce journal.',
    apiError_TRANSCRIPT_TOO_LONG:
      'Cette transcription dépasse ce que Thoughty conserve (50 000 caractères). Transcrivez un enregistrement plus court.',
    apiError_DIARY_DELETE_CHOICE_REQUIRED:
      'Choisissez ce que deviennent vos entrées de ce journal avant de le supprimer.',
  },
  es: {
    apiError_ENTRY_NOT_FOUND: 'No se encontró esta entrada.',
    apiError_ENTRIES_NOT_FOUND: 'No se encontró ninguna de estas entradas.',
    apiError_ENTRY_PIN_LIMIT_REACHED: 'Llegaste al límite de entradas fijadas. Desfija una primero.',
    apiError_ENTRY_REVISION_NOT_FOUND: 'No se encontró esta versión.',
    apiError_ENTRY_TASKS_MARKDOWN_ONLY: 'Solo las entradas en Markdown tienen listas de tareas.',
    apiError_ENTRY_TASK_CHANGED: 'Esa línea ya no es una tarea. Recarga la entrada y vuelve a intentarlo.',
    apiError_ENTRY_TASK_STALE:
      'Esa tarea cambió en su entrada desde que se cargó la lista. La lista ya está al día: revísala y vuelve a intentarlo.',
    apiError_ENTRY_SEALED:
      'Esta entrada está sellada como cápsula del tiempo hasta que se abra. Ábrela antes de tiempo para cambiarla.',
    apiError_ENTRY_NOT_SEALED: 'Esta entrada no está sellada.',
    apiError_ENTRY_RANDOM_NO_MATCH:
      'Ninguna entrada coincide con estos filtros, así que no hay nada entre lo que elegir.',
    apiError_ENTRY_READER_NO_MATCH: 'Ninguna entrada coincide con estos filtros, así que no hay nada que leer.',
    apiError_ENTRY_CHAT_NO_MATCH:
      'Ninguna entrada coincide con estos filtros y fechas, así que no hay nada de qué hablar.',
    apiError_ENTRY_READER_NOT_FOUND: 'Esta entrada ya no está entre las que se están leyendo.',
    apiError_TIME_CAPSULE_DATE_INVALID: 'Elige una fecha de apertura entre mañana y dentro de 50 años.',
    apiError_REREAD_DATE_INVALID: 'Elige un día para releerla entre mañana y dentro de 50 años.',
    apiError_TAG_RENAME_SAME_NAME: 'El nuevo nombre de la etiqueta debe ser distinto.',
    apiError_TAG_NOT_FOUND: 'Ninguna entrada tiene esta etiqueta.',
    apiError_RECYCLE_BIN_ENTRIES_NOT_FOUND: 'Estas entradas ya no están en la papelera.',
    apiError_CONTENT_LOCKED: 'Esto está bloqueado. Quita el desenfoque con tu PIN para verlo.',
    apiError_CONTENT_LOCKED_PRIVATE:
      'Los diarios y las entradas bloqueados siguen siendo privados. Quita el bloqueo primero.',
    apiError_CONTENT_PIN_NOT_SET: 'Primero establece un PIN en tu perfil.',
    apiError_CONTENT_PIN_INCORRECT: 'PIN incorrecto.',
    apiError_CONTENT_PIN_BLOCKED: 'Demasiados PIN incorrectos. Espera un momento y vuelve a intentarlo.',
    apiError_CONTENT_PIN_PROOF_REQUIRED: 'Escribe tu PIN actual o la contraseña de tu cuenta.',
    apiError_DIARY_NOT_FOUND: 'No se encontró este diario.',
    apiError_DIARY_NAME_TAKEN: 'Ya existe un diario con este nombre.',
    apiError_DIARY_DEFAULT_NOT_DELETABLE: 'El diario predeterminado no se puede eliminar.',
    apiError_DIARY_AI_OFF: 'La IA está desactivada en este diario. Actívala en Gestionar diarios para usar la IA aquí.',
    apiError_DIARY_AI_CONSENT_REQUIRED:
      'Este diario pregunta antes de cada solicitud a la IA. Vuelve a intentarlo para ver lo que se enviaría y confirmarlo.',
    apiError_DIARY_AI_LOCAL:
      'Este diario usa solo tu propio modelo de IA, así que Thoughty no envía su texto a su proveedor de IA. Recarga la página para usar tu modelo.',
    apiError_SETTINGS_RESERVED: 'Algunos de estos ajustes no se pueden cambiar aquí.',
    apiError_ENTRY_TEMPLATES_INVALID: 'No se pudieron leer tus plantillas. Recarga la página y vuelve a intentarlo.',
    apiError_ENTRY_TEMPLATE_NAME_TOO_LONG: 'El nombre de una plantilla puede tener hasta 100 caracteres.',
    apiError_SAVED_SEARCH_NOT_FOUND: 'Esta búsqueda guardada ya no existe.',
    apiError_SAVED_SEARCH_NAME_TAKEN: 'Ya tienes una búsqueda guardada con este nombre.',
    apiError_SAVED_SEARCH_LIMIT_REACHED: 'Llegaste al límite de búsquedas guardadas. Elimina una primero.',
    apiError_COMPOSER_DRAFT_CONFLICT: 'Este borrador se cambió en otro dispositivo.',
    apiError_SHARE_LINK_NOT_FOUND: 'Este enlace ya no existe.',
    apiError_SHARE_LINK_LIMIT_REACHED: 'Llegaste al límite de enlaces para compartir activos. Revoca uno primero.',
    apiError_SHARE_LINK_EXPIRY_INVALID: 'Elige una caducidad entre una hora y un año.',
    apiError_ACCESS_TOKEN_NOT_FOUND: 'Este token de acceso ya no existe.',
    apiError_ACCESS_TOKEN_LIMIT_REACHED: 'Llegaste al límite de tokens de acceso. Revoca uno primero.',
    apiError_ACCESS_TOKEN_INVALID: 'El token de acceso falta, es desconocido, se revocó o caducó.',
    apiError_ACCESS_TOKEN_SCOPE_MISSING: 'Este token de acceso no permite eso.',
    apiError_LIFE_ERA_NOT_FOUND: 'Esta etapa de la vida ya no existe.',
    apiError_LIFE_ERA_NAME_TAKEN: 'Ya tienes una etapa de la vida con este nombre.',
    apiError_LIFE_ERA_LIMIT_REACHED: 'Llegaste al límite de etapas de la vida. Elimina una primero.',
    apiError_LIFE_ERA_DATES_INVALID: 'Una etapa de la vida no puede terminar antes de empezar.',
    apiError_CALENDAR_FILE_INVALID:
      'Este archivo no es un calendario. Elige un archivo .ics exportado desde tu aplicación de calendario.',
    apiError_CALENDAR_EVENT_LIMIT_REACHED:
      'Esto superaría el límite de 10.000 eventos importados. Quita primero los eventos importados.',
    apiError_PERSON_NOT_FOUND: 'Esta persona ya no existe.',
    apiError_PERSON_MERGE_SAME: 'Elige otra persona para fusionarla.',
    apiError_PERSON_DATE_INVALID: 'Este día no existe en ese mes (el 29 de febrero, solo en un año bisiesto).',
    apiError_PERSON_DATE_YEAR_INVALID: 'Escribe el año con cuatro cifras, a partir de 1000.',
    apiError_PERSON_DATE_IN_FUTURE: 'Con su año, la fecha no puede estar en el futuro.',
    apiError_PERSON_DATE_BIRTHDAY_TWICE:
      'Una persona tiene un solo cumpleaños: convierte la otra fecha en un aniversario.',
    apiError_PERSON_CONTACT_IN_FUTURE: 'El último contacto no puede ser posterior a hoy.',
    apiError_ATTACHMENT_NOT_FOUND: 'No se encontró este adjunto.',
    apiError_ATTACHMENT_FILE_NOT_FOUND: 'No se encontró este archivo.',
    apiError_ATTACHMENT_FILE_MISSING: 'Elige un archivo para subirlo.',
    apiError_ATTACHMENT_TYPE_NOT_ALLOWED: 'Este tipo de archivo no se puede adjuntar.',
    apiError_ATTACHMENT_TOO_LARGE: 'Este archivo supera el límite de subida.',
    apiError_ATTACHMENT_CONTENT_MISMATCH: 'El contenido de este archivo no coincide con su tipo.',
    apiError_ATTACHMENT_NOT_VIDEO: 'Solo un video puede tener una imagen de portada.',
    apiError_ATTACHMENT_RANGE_NOT_SATISFIABLE: 'Esa parte del archivo no existe.',
    apiError_ATTACHMENT_EXPORT_TOO_LARGE: 'Un adjunto es demasiado grande para incluirlo.',
    apiError_ATTACHMENT_NOT_AUDIO: 'Solo se pueden transcribir las grabaciones de audio.',
    apiError_TRANSCRIPTION_FAILED: 'No se pudo transcribir la grabación. Vuelve a intentarlo más tarde.',
    apiError_TRANSCRIPT_LOCAL_DIARY_ONLY:
      'Solo una grabación de un diario configurado con tu propio modelo conserva una transcripción hecha por él. Recarga la página para ver el ajuste de IA de este diario.',
    apiError_TRANSCRIPT_TOO_LONG:
      'Esta transcripción es más larga de lo que guarda Thoughty (50.000 caracteres). Transcribe una grabación más corta.',
    apiError_DIARY_DELETE_CHOICE_REQUIRED: 'Elige qué pasa con tus entradas de este diario antes de eliminarlo.',
  },
};
