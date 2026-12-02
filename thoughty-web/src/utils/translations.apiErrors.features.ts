import type { Language } from './translations';
import type { ApiErrorTranslationKey } from './translations.apiErrors';

/** The API error codes of the features beside the journal: books, AI, cloud sync, the memoir, emails, stats and reviews, contact and reminders. */
export type FeatureApiErrorTranslationKey = Extract<
  ApiErrorTranslationKey,
  | 'apiError_BOOK_COVER_INVALID'
  | 'apiError_BOOK_TOO_LARGE_FOR_VERSION'
  | 'apiError_BOOK_VERSION_NOT_FOUND'
  | 'apiError_BOOK_SAVED_SEARCH_REQUIRED'
  | 'apiError_BOOK_SAVED_SEARCH_SEMANTIC'
  | 'apiError_BOOK_PICKED_ENTRIES_REQUIRED'
  | 'apiError_BOOK_PICKED_ENTRIES_LIMIT'
  | 'apiError_BOOK_PICKED_ENTRIES_UNAVAILABLE'
  | 'apiError_BOOK_DEDICATION_TOO_LONG'
  | 'apiError_BOOK_EPIGRAPH_TOO_LONG'
  | 'apiError_BOOK_AI_NARRATIVE_KEY_REQUIRED'
  | 'apiError_BOOK_AI_DIARY_OFF'
  | 'apiError_BOOK_AI_FRAMING_KEY_REQUIRED'
  | 'apiError_AI_KEY_NOT_CONFIGURED'
  | 'apiError_AI_KEY_REJECTED'
  | 'apiError_AI_PERSONAL_KEY_REQUIRED'
  | 'apiError_AI_CONTENT_REQUIRED'
  | 'apiError_AI_TAGGED_ENTRIES_REQUIRED'
  | 'apiError_AI_PROVIDER_FAILED'
  | 'apiError_AI_ACCESS_DISABLED'
  | 'apiError_CLOUD_NOT_CONNECTED'
  | 'apiError_CLOUD_CONNECTION_EXPIRED'
  | 'apiError_CLOUD_UNKNOWN_PROVIDER'
  | 'apiError_CLOUD_PROVIDER_NOT_CONFIGURED'
  | 'apiError_CLOUD_AUTHORIZATION_REJECTED'
  | 'apiError_CLOUD_PROVIDER_FAILED'
  | 'apiError_MEMOIR_UNKNOWN_QUESTION'
  | 'apiError_MEMOIR_NOT_STARTED'
  | 'apiError_MEMOIR_ALREADY_STARTED'
  | 'apiError_MEMOIR_DIARY_REQUIRED'
  | 'apiError_MEMOIR_ANSWER_EMPTY'
  | 'apiError_MEMOIR_ALREADY_ANSWERED'
  | 'apiError_MEMOIR_NO_OPEN_QUESTION'
  | 'apiError_MEMOIR_PHOTO_EMPTY'
  | 'apiError_MEMOIR_PHOTO_NOT_IMAGE'
  | 'apiError_MEMOIR_PHOTO_IN_USE'
  | 'apiError_ON_THIS_DAY_UNSUBSCRIBE_INVALID'
  | 'apiError_EMAIL_UNSUBSCRIBE_INVALID'
  | 'apiError_STATS_INVALID_DATE_RANGE'
  | 'apiError_REVIEW_YEAR_EMPTY'
  | 'apiError_REVIEW_MOOD_UNAVAILABLE'
  | 'apiError_REVIEW_WEEK_EMPTY'
  | 'apiError_REVIEW_REFLECTION_UNAVAILABLE'
  | 'apiError_FEATURE_REQUEST_NOT_FOUND'
  | 'apiError_CONTACT_INVALID_REQUEST'
  | 'apiError_CONTACT_NOT_CONFIGURED'
  | 'apiError_CONTACT_NOT_SENT'
  | 'apiError_PUSH_NOT_CONFIGURED'
  | 'apiError_PUSH_SERVICE_UNSUPPORTED'
  | 'apiError_PUSH_DEVICE_LIMIT_REACHED'
  | 'apiError_PUSH_DEVICE_NOT_FOUND'
>;

export const featureApiErrorsTranslations: Record<Language, Record<FeatureApiErrorTranslationKey, string>> = {
  en: {
    apiError_BOOK_COVER_INVALID: 'The cover image must be a valid PNG or JPEG file within the size limits.',
    apiError_BOOK_TOO_LARGE_FOR_VERSION: 'This book is too large to save as a version.',
    apiError_BOOK_VERSION_NOT_FOUND: 'This book version could not be found.',
    apiError_BOOK_SAVED_SEARCH_REQUIRED: 'Choose a saved search to build the book from.',
    apiError_BOOK_SAVED_SEARCH_SEMANTIC:
      'A book cannot be built from a meaning search. Choose a saved search that matches words.',
    apiError_BOOK_PICKED_ENTRIES_REQUIRED: 'Pick at least one entry for the book.',
    apiError_BOOK_PICKED_ENTRIES_LIMIT: 'Too many entries are picked for one book. Remove some and try again.',
    apiError_BOOK_PICKED_ENTRIES_UNAVAILABLE:
      'Some picked entries no longer exist or are in the recycle bin. Remove them and try again.',
    apiError_BOOK_DEDICATION_TOO_LONG: 'The dedication is too long. Shorten it to 300 characters or fewer.',
    apiError_BOOK_EPIGRAPH_TOO_LONG: 'The epigraph is too long. Shorten it to 500 characters or fewer.',
    apiError_BOOK_AI_NARRATIVE_KEY_REQUIRED:
      'The AI narrative needs an OpenRouter API key. Turn the AI narrative off to download a plain book.',
    apiError_BOOK_AI_DIARY_OFF:
      'This book holds entries from a diary with AI off or set to ask each time. Turn off the AI prose and chapter introductions, or leave that diary out.',
    apiError_BOOK_AI_FRAMING_KEY_REQUIRED:
      'AI chapter introductions need an OpenRouter API key. Turn them off to generate the book without them.',
    apiError_AI_KEY_NOT_CONFIGURED: 'No OpenRouter API key is set up. Add one in your profile to use AI features.',
    apiError_AI_KEY_REJECTED: 'OpenRouter rejected this API key.',
    apiError_AI_PERSONAL_KEY_REQUIRED: 'Add your own OpenRouter API key to see its usage.',
    apiError_AI_CONTENT_REQUIRED: 'Write something in the entry first.',
    apiError_AI_TAGGED_ENTRIES_REQUIRED: 'Tag a few entries first to get inspiration from them.',
    apiError_AI_PROVIDER_FAILED: 'The AI service did not answer properly. Try again later.',
    apiError_AI_ACCESS_DISABLED: 'An admin turned AI features off for your account. Everything else works as usual.',
    apiError_CLOUD_NOT_CONNECTED: 'This cloud service is not connected. Connect it first.',
    apiError_CLOUD_CONNECTION_EXPIRED: 'The connection to this cloud service has expired. Please reconnect.',
    apiError_CLOUD_UNKNOWN_PROVIDER: 'This cloud service is not supported.',
    apiError_CLOUD_PROVIDER_NOT_CONFIGURED: 'This cloud service is not set up on this server.',
    apiError_CLOUD_AUTHORIZATION_REJECTED: 'The cloud service did not accept this sign-in. Please connect again.',
    apiError_CLOUD_PROVIDER_FAILED: 'The cloud service could not complete this request. Please try again later.',
    apiError_MEMOIR_UNKNOWN_QUESTION: 'This memoir question no longer exists.',
    apiError_MEMOIR_NOT_STARTED: 'The guided memoir has not been started.',
    apiError_MEMOIR_ALREADY_STARTED: 'The guided memoir has already been started.',
    apiError_MEMOIR_DIARY_REQUIRED: 'Choose a diary for your memoir first.',
    apiError_MEMOIR_ANSWER_EMPTY: 'Write an answer or attach a recording.',
    apiError_MEMOIR_ALREADY_ANSWERED: 'This question already has an answer.',
    apiError_MEMOIR_NO_OPEN_QUESTION: 'This week has no unanswered question to set aside.',
    apiError_MEMOIR_PHOTO_EMPTY: 'Tell what is happening in the photo.',
    apiError_MEMOIR_PHOTO_NOT_IMAGE: 'A photo story starts from a JPEG, PNG, GIF or WebP picture.',
    apiError_MEMOIR_PHOTO_IN_USE: 'This picture is already on an entry. Choose the photo again to upload it anew.',
    apiError_ON_THIS_DAY_UNSUBSCRIBE_INVALID:
      'This unsubscribe link is not valid. Turn the emails off in your profile instead.',
    apiError_EMAIL_UNSUBSCRIBE_INVALID:
      'This unsubscribe link is not valid. Turn the emails off in your profile instead.',
    apiError_STATS_INVALID_DATE_RANGE: 'The start date must be on or before the end date.',
    apiError_REVIEW_YEAR_EMPTY: 'There are no entries to read in this year.',
    apiError_REVIEW_MOOD_UNAVAILABLE: 'The mood of the year could not be read right now.',
    apiError_REVIEW_WEEK_EMPTY: 'There are no entries to read in the past seven days.',
    apiError_REVIEW_REFLECTION_UNAVAILABLE: 'Your week could not be read right now. Please try again in a moment.',
    apiError_FEATURE_REQUEST_NOT_FOUND: 'This feature request could not be found.',
    apiError_CONTACT_INVALID_REQUEST: 'This message could not be accepted.',
    apiError_CONTACT_NOT_CONFIGURED:
      'Messages cannot be sent from this page right now. Share ideas on the community board instead.',
    apiError_CONTACT_NOT_SENT: 'Your message could not be sent. Try again in a few minutes.',
    apiError_PUSH_NOT_CONFIGURED: 'Reminders on devices aren’t available on this server.',
    apiError_PUSH_SERVICE_UNSUPPORTED:
      'This browser’s notification service isn’t supported. Try Chrome, Edge, Firefox or Safari.',
    apiError_PUSH_DEVICE_LIMIT_REACHED:
      'The reminder is on for as many devices as allowed ({pushDevices}). Remove one, then try again.',
    apiError_PUSH_DEVICE_NOT_FOUND: 'This device no longer has the reminder.',
  },
  fr: {
    apiError_BOOK_COVER_INVALID:
      'L’image de couverture doit être un fichier PNG ou JPEG valide, dans les limites de taille.',
    apiError_BOOK_TOO_LARGE_FOR_VERSION: 'Ce livre est trop volumineux pour être enregistré comme version.',
    apiError_BOOK_VERSION_NOT_FOUND: 'Cette version du livre est introuvable.',
    apiError_BOOK_SAVED_SEARCH_REQUIRED: 'Choisissez une recherche enregistrée pour composer le livre.',
    apiError_BOOK_SAVED_SEARCH_SEMANTIC:
      'Un livre ne peut pas venir d’une recherche par le sens. Choisissez une recherche enregistrée par mots.',
    apiError_BOOK_PICKED_ENTRIES_REQUIRED: 'Choisissez au moins une entrée pour le livre.',
    apiError_BOOK_PICKED_ENTRIES_LIMIT: 'Trop d’entrées sont choisies pour un seul livre. Retirez-en et réessayez.',
    apiError_BOOK_PICKED_ENTRIES_UNAVAILABLE:
      'Certaines entrées choisies n’existent plus ou sont dans la corbeille. Retirez-les et réessayez.',
    apiError_BOOK_DEDICATION_TOO_LONG: 'La dédicace est trop longue. Raccourcissez-la à 300 caractères au plus.',
    apiError_BOOK_EPIGRAPH_TOO_LONG: 'L’épigraphe est trop longue. Raccourcissez-la à 500 caractères au plus.',
    apiError_BOOK_AI_NARRATIVE_KEY_REQUIRED:
      'Le récit IA nécessite une clé API OpenRouter. Désactivez le récit IA pour télécharger un livre simple.',
    apiError_BOOK_AI_DIARY_OFF:
      'Ce livre contient des entrées d\'un journal où l\'IA est désactivée ou demande à chaque fois. Désactivez la prose et les introductions de chapitre IA, ou laissez ce journal de côté.',
    apiError_BOOK_AI_FRAMING_KEY_REQUIRED:
      'Les introductions de chapitre IA nécessitent une clé API OpenRouter. Désactivez-les pour générer le livre sans elles.',
    apiError_AI_KEY_NOT_CONFIGURED:
      'Aucune clé API OpenRouter n’est configurée. Ajoutez-en une dans votre profil pour utiliser l’IA.',
    apiError_AI_KEY_REJECTED: 'OpenRouter a refusé cette clé API.',
    apiError_AI_PERSONAL_KEY_REQUIRED: 'Ajoutez votre propre clé API OpenRouter pour voir sa consommation.',
    apiError_AI_CONTENT_REQUIRED: 'Écrivez d’abord quelque chose dans l’entrée.',
    apiError_AI_TAGGED_ENTRIES_REQUIRED: 'Taguez d’abord quelques entrées pour vous en inspirer.',
    apiError_AI_PROVIDER_FAILED: 'Le service d’IA n’a pas répondu correctement. Réessayez plus tard.',
    apiError_AI_ACCESS_DISABLED:
      'Un administrateur a désactivé les fonctions d’IA pour votre compte. Tout le reste fonctionne comme d’habitude.',
    apiError_CLOUD_NOT_CONNECTED: 'Ce service cloud n’est pas connecté. Connectez-le d’abord.',
    apiError_CLOUD_CONNECTION_EXPIRED: 'La connexion à ce service cloud a expiré. Veuillez le reconnecter.',
    apiError_CLOUD_UNKNOWN_PROVIDER: 'Ce service cloud n’est pas pris en charge.',
    apiError_CLOUD_PROVIDER_NOT_CONFIGURED: 'Ce service cloud n’est pas configuré sur ce serveur.',
    apiError_CLOUD_AUTHORIZATION_REJECTED:
      'Le service cloud n’a pas accepté cette connexion. Veuillez vous reconnecter.',
    apiError_CLOUD_PROVIDER_FAILED: 'Le service cloud n’a pas pu traiter cette demande. Veuillez réessayer plus tard.',
    apiError_MEMOIR_UNKNOWN_QUESTION: 'Cette question des mémoires n’existe plus.',
    apiError_MEMOIR_NOT_STARTED: 'Les mémoires guidées n’ont pas été commencées.',
    apiError_MEMOIR_ALREADY_STARTED: 'Les mémoires guidées ont déjà été commencées.',
    apiError_MEMOIR_DIARY_REQUIRED: 'Choisissez d’abord un journal pour vos mémoires.',
    apiError_MEMOIR_ANSWER_EMPTY: 'Écrivez une réponse ou joignez un enregistrement.',
    apiError_MEMOIR_ALREADY_ANSWERED: 'Cette question a déjà une réponse.',
    apiError_MEMOIR_NO_OPEN_QUESTION: 'Cette semaine n’a pas de question sans réponse à mettre de côté.',
    apiError_MEMOIR_PHOTO_EMPTY: 'Racontez ce qui se passe sur la photo.',
    apiError_MEMOIR_PHOTO_NOT_IMAGE: 'Un récit photo part d’une image JPEG, PNG, GIF ou WebP.',
    apiError_MEMOIR_PHOTO_IN_USE:
      'Cette image est déjà sur une entrée. Choisissez de nouveau la photo pour l’envoyer à nouveau.',
    apiError_ON_THIS_DAY_UNSUBSCRIBE_INVALID:
      'Ce lien de désabonnement n’est pas valide. Désactivez plutôt les e-mails dans votre profil.',
    apiError_EMAIL_UNSUBSCRIBE_INVALID:
      'Ce lien de désabonnement n’est pas valide. Désactivez plutôt les e-mails dans votre profil.',
    apiError_STATS_INVALID_DATE_RANGE: 'La date de début doit précéder ou être égale à la date de fin.',
    apiError_REVIEW_YEAR_EMPTY: 'Il n’y a aucune entrée à lire pour cette année.',
    apiError_REVIEW_MOOD_UNAVAILABLE: 'L’humeur de l’année n’a pas pu être lue pour le moment.',
    apiError_REVIEW_WEEK_EMPTY: 'Il n’y a aucune entrée à lire ces sept derniers jours.',
    apiError_REVIEW_REFLECTION_UNAVAILABLE:
      'Votre semaine n’a pas pu être lue pour le moment. Réessayez dans un instant.',
    apiError_FEATURE_REQUEST_NOT_FOUND: 'Cette demande de fonctionnalité est introuvable.',
    apiError_CONTACT_INVALID_REQUEST: 'Ce message n’a pas pu être accepté.',
    apiError_CONTACT_NOT_CONFIGURED:
      'Les messages ne peuvent pas être envoyés depuis cette page pour le moment. Partagez plutôt vos idées sur le tableau de la communauté.',
    apiError_CONTACT_NOT_SENT: 'Votre message n’a pas pu être envoyé. Réessayez dans quelques minutes.',
    apiError_PUSH_NOT_CONFIGURED: 'Les rappels sur les appareils ne sont pas disponibles sur ce serveur.',
    apiError_PUSH_SERVICE_UNSUPPORTED:
      'Le service de notifications de ce navigateur n’est pas pris en charge. Essayez Chrome, Edge, Firefox ou Safari.',
    apiError_PUSH_DEVICE_LIMIT_REACHED:
      'Le rappel est déjà activé sur autant d’appareils que permis ({pushDevices}). Retirez-en un, puis réessayez.',
    apiError_PUSH_DEVICE_NOT_FOUND: 'Cet appareil n’a plus le rappel.',
  },
  es: {
    apiError_BOOK_COVER_INVALID:
      'La imagen de portada debe ser un archivo PNG o JPEG válido dentro de los límites de tamaño.',
    apiError_BOOK_TOO_LARGE_FOR_VERSION: 'Este libro es demasiado grande para guardarlo como versión.',
    apiError_BOOK_VERSION_NOT_FOUND: 'No se encontró esta versión del libro.',
    apiError_BOOK_SAVED_SEARCH_REQUIRED: 'Elige una búsqueda guardada a partir de la cual crear el libro.',
    apiError_BOOK_SAVED_SEARCH_SEMANTIC:
      'No se puede crear un libro a partir de una búsqueda por significado. Elige una búsqueda guardada que busque palabras.',
    apiError_BOOK_PICKED_ENTRIES_REQUIRED: 'Elige al menos una entrada para el libro.',
    apiError_BOOK_PICKED_ENTRIES_LIMIT:
      'Hay demasiadas entradas elegidas para un libro. Quita algunas y vuelve a intentarlo.',
    apiError_BOOK_PICKED_ENTRIES_UNAVAILABLE:
      'Algunas entradas elegidas ya no existen o están en la papelera. Quítalas y vuelve a intentarlo.',
    apiError_BOOK_DEDICATION_TOO_LONG: 'La dedicatoria es demasiado larga. Acórtala a 300 caracteres o menos.',
    apiError_BOOK_EPIGRAPH_TOO_LONG: 'El epígrafe es demasiado largo. Acórtalo a 500 caracteres o menos.',
    apiError_BOOK_AI_NARRATIVE_KEY_REQUIRED:
      'La narración con IA necesita una clave de API de OpenRouter. Desactiva la narración con IA para descargar un libro sencillo.',
    apiError_BOOK_AI_DIARY_OFF:
      'Este libro contiene entradas de un diario con la IA desactivada o configurada para preguntar cada vez. Desactiva la prosa con IA y las introducciones de los capítulos, o deja fuera ese diario.',
    apiError_BOOK_AI_FRAMING_KEY_REQUIRED:
      'Las introducciones de capítulo con IA necesitan una clave de API de OpenRouter. Desactívalas para generar el libro sin ellas.',
    apiError_AI_KEY_NOT_CONFIGURED:
      'No hay ninguna clave de API de OpenRouter configurada. Añade una en tu perfil para usar las funciones de IA.',
    apiError_AI_KEY_REJECTED: 'OpenRouter rechazó esta clave de API.',
    apiError_AI_PERSONAL_KEY_REQUIRED: 'Añade tu propia clave de API de OpenRouter para ver su uso.',
    apiError_AI_CONTENT_REQUIRED: 'Escribe algo en la entrada primero.',
    apiError_AI_TAGGED_ENTRIES_REQUIRED: 'Etiqueta algunas entradas primero para inspirarte en ellas.',
    apiError_AI_PROVIDER_FAILED: 'El servicio de IA no respondió correctamente. Vuelve a intentarlo más tarde.',
    apiError_AI_ACCESS_DISABLED:
      'Un administrador desactivó las funciones de IA de tu cuenta. Todo lo demás funciona como siempre.',
    apiError_CLOUD_NOT_CONNECTED: 'Este servicio en la nube no está conectado. Conéctalo primero.',
    apiError_CLOUD_CONNECTION_EXPIRED: 'La conexión con este servicio en la nube caducó. Vuelve a conectarlo.',
    apiError_CLOUD_UNKNOWN_PROVIDER: 'Este servicio en la nube no es compatible.',
    apiError_CLOUD_PROVIDER_NOT_CONFIGURED: 'Este servicio en la nube no está configurado en este servidor.',
    apiError_CLOUD_AUTHORIZATION_REJECTED:
      'El servicio en la nube no aceptó este inicio de sesión. Vuelve a conectarlo.',
    apiError_CLOUD_PROVIDER_FAILED:
      'El servicio en la nube no pudo completar esta solicitud. Vuelve a intentarlo más tarde.',
    apiError_MEMOIR_UNKNOWN_QUESTION: 'Esta pregunta de las memorias ya no existe.',
    apiError_MEMOIR_NOT_STARTED: 'Las memorias guiadas no se han empezado.',
    apiError_MEMOIR_ALREADY_STARTED: 'Las memorias guiadas ya se empezaron.',
    apiError_MEMOIR_DIARY_REQUIRED: 'Elige primero un diario para tus memorias.',
    apiError_MEMOIR_ANSWER_EMPTY: 'Escribe una respuesta o adjunta una grabación.',
    apiError_MEMOIR_ALREADY_ANSWERED: 'Esta pregunta ya tiene una respuesta.',
    apiError_MEMOIR_NO_OPEN_QUESTION: 'Esta semana no hay ninguna pregunta sin responder que dejar para más adelante.',
    apiError_MEMOIR_PHOTO_EMPTY: 'Cuenta lo que está pasando en la foto.',
    apiError_MEMOIR_PHOTO_NOT_IMAGE: 'Una historia con foto parte de una imagen JPEG, PNG, GIF o WebP.',
    apiError_MEMOIR_PHOTO_IN_USE: 'Esta imagen ya está en una entrada. Vuelve a elegir la foto para subirla de nuevo.',
    apiError_ON_THIS_DAY_UNSUBSCRIBE_INVALID:
      'Este enlace para darse de baja no es válido. Desactiva los correos en tu perfil.',
    apiError_EMAIL_UNSUBSCRIBE_INVALID:
      'Este enlace para darse de baja no es válido. Desactiva los correos en tu perfil.',
    apiError_STATS_INVALID_DATE_RANGE: 'La fecha de inicio debe ser igual o anterior a la fecha de fin.',
    apiError_REVIEW_YEAR_EMPTY: 'No hay entradas que leer en este año.',
    apiError_REVIEW_MOOD_UNAVAILABLE: 'No se pudo leer el estado de ánimo del año en este momento.',
    apiError_REVIEW_WEEK_EMPTY: 'No hay entradas que leer en los últimos siete días.',
    apiError_REVIEW_REFLECTION_UNAVAILABLE:
      'No se pudo leer tu semana en este momento. Vuelve a intentarlo en un rato.',
    apiError_FEATURE_REQUEST_NOT_FOUND: 'No se encontró esta propuesta de función.',
    apiError_CONTACT_INVALID_REQUEST: 'No se pudo aceptar este mensaje.',
    apiError_CONTACT_NOT_CONFIGURED:
      'Ahora mismo no se pueden enviar mensajes desde esta página. Comparte tus ideas en el tablón de la comunidad.',
    apiError_CONTACT_NOT_SENT: 'No se pudo enviar tu mensaje. Vuelve a intentarlo en unos minutos.',
    apiError_PUSH_NOT_CONFIGURED: 'Los recordatorios en los dispositivos no están disponibles en este servidor.',
    apiError_PUSH_SERVICE_UNSUPPORTED:
      'El servicio de notificaciones de este navegador no es compatible. Prueba con Chrome, Edge, Firefox o Safari.',
    apiError_PUSH_DEVICE_LIMIT_REACHED:
      'El recordatorio está activado en el máximo de dispositivos permitido ({pushDevices}). Quita uno y vuelve a intentarlo.',
    apiError_PUSH_DEVICE_NOT_FOUND: 'Este dispositivo ya no tiene el recordatorio.',
  },
};
