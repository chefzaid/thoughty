import type { Language } from './translations';

/** Journal entries: the entry cards and their actions, attachments, bulk selection, history, cross-references, highlights and listening. */
export type JournalTranslationKey =
  | "deleteEntryTitle"
  | "deleteEntryMessage"
  | "noEntriesFound"
  | "entryWordCount_one"
  | "entryWordCount_other"
  | "entryReadingTimeMinutes"
  | "entryReadingTimeLessThanMinute"
  | "entryTemplate"
  | "noEntryTemplate"
  | "saveEntryTemplate"
  | "deleteEntryTemplate"
  | "backToSource"
  | "navigateToEntryOn"
  | "backlinks"
  | "backlinksCount_one"
  | "backlinksCount_other"
  | "entryNotFound"
  | "entryNotFoundMessage"
  | "entryReferenceHint"
  | "highlightsTitle"
  | "randomThought"
  | "onThisDay"
  | "yearsAgo_one"
  | "yearsAgo_other"
  | "randomize"
  | "highlightsError"
  | "seeHighlights"
  | "highlights"
  | "noHighlights"
  | "listen"
  | "stopListening"
  | "listenThisEntry"
  | "listenFromHere"
  | "bulkModeEnter"
  | "bulkModeExit"
  | "bulkSelected_one"
  | "bulkSelected_other"
  | "bulkDelete"
  | "bulkMakePublic"
  | "bulkMakePrivate"
  | "bulkRephrase"
  | "bulkAddTags"
  | "bulkMove"
  | "bulkClearSelection"
  | "bulkSelectEntry"
  | "bulkDeleteTitle"
  | "bulkDeleteMessage_one"
  | "bulkDeleteMessage_other"
  | "selectTags"
  | "attachFiles"
  | "removeAttachmentNamed"
  | "attachmentTypeNotAllowed"
  | "attachmentTooLarge"
  | "attachmentRejected"
  | "previewAttachment"
  | "captionsUnavailable"
  | "downloadAttachment"
  | "transcribeAudio"
  | "transcribingAudio"
  | "audioTranscript"
  | "copyTranscript"
  | "transcriptCopied"
  | "audioTranscriptionFailed"
  | "favorite"
  | "unfavorite"
  | "pinEntry"
  | "unpinEntry"
  | "pinUpdateFailed"
  | "taskUpdateFailed"
  | "pinned"
  | "pinnedEntries"
  | "favorites"
  | "filterFavorites"
  | "archive"
  | "unarchive"
  | "archived"
  | "activeEntries"
  | "filterArchived"
  | "bulkArchive"
  | "bulkUnarchive"
  | "entryPermalink"
  | "shareEntry"
  | "entryLinkCopied"
  | "moreActions"
  | "useAsStartingPoint"
  | "startFromEntryReplaceTitle"
  | "startFromEntryReplaceMessage"
  | "startFromEntryReplaceConfirm"
  | "writeReply"
  | "writeReplyToEntry"
  | "writeReplyToNumberedEntry"
  | "replyReplaceMessage"
  | "dragToReorder"
  | "history"
  | "viewHistory"
  | "noRevisions"
  | "revision";

export const journalTranslations: Record<Language, Record<JournalTranslationKey, string>> = {
  en: {
    deleteEntryTitle: "Delete Entry",
    deleteEntryMessage:
      "Move this entry to the recycle bin? You can restore it from there for 30 days.",
    noEntriesFound: "No entries found",
    entryWordCount_one: "{count} word",
    entryWordCount_other: "{count} words",
    entryReadingTimeMinutes: "{minutes} min read",
    entryReadingTimeLessThanMinute: "<1 min read",
    entryTemplate: "Entry template",
    noEntryTemplate: "Choose a template",
    saveEntryTemplate: "Save template",
    deleteEntryTemplate: "Delete template",
    backToSource: "Back to source entry",
    navigateToEntryOn: "Navigate to entry on {date}{index}",
    backlinks: "Backlinks",
    backlinksCount_one: "{count} link",
    backlinksCount_other: "{count} links",
    entryNotFound: "Entry not found",
    entryNotFoundMessage:
      "This entry may have been deleted, or the link is no longer valid.",
    entryReferenceHint:
      'Tip: Reference other entries by writing "[[yyyy-mm-dd]]" or "[[yyyy-mm-dd#X]]" where X is the index of the entry for that day ("[[yyyy-mm-dd#X@writer]]" for a co-writer\'s entry in a shared diary), and mention someone with "@name"',
    highlightsTitle: "Highlights",
    randomThought: "Random Thought",
    onThisDay: "On This Day",
    yearsAgo_one: "{count} year ago",
    yearsAgo_other: "{count} years ago",
    randomize: "Randomize",
    highlightsError: "Failed to load highlights",
    seeHighlights: "See Highlights of the Day",
    highlights: "Highlights",
    noHighlights:
      "No highlights available yet. Start writing entries to see them here!",
    listen: "Listen",
    stopListening: "Stop listening",
    listenThisEntry: "Read this entry",
    listenFromHere: "Read from here onwards",
    bulkModeEnter: "Select",
    bulkModeExit: "Cancel selection",
    bulkSelected_one: "{count} selected",
    bulkSelected_other: "{count} selected",
    bulkDelete: "Delete",
    bulkMakePublic: "Make public",
    bulkMakePrivate: "Make private",
    bulkRephrase: "Rephrase",
    bulkAddTags: "Add tags",
    bulkMove: "Move to diary",
    bulkClearSelection: "Clear",
    bulkSelectEntry: "Select this entry",
    bulkDeleteTitle: "Delete entries",
    bulkDeleteMessage_one: "Move {count} entry to the recycle bin? You can restore it from there for 30 days.",
    bulkDeleteMessage_other: "Move {count} entries to the recycle bin? You can restore them from there for 30 days.",
    selectTags: "Select tags...",
    attachFiles: "Attach files",
    removeAttachmentNamed: "Remove attachment {name}",
    attachmentTypeNotAllowed:
      "This file type is not allowed. Allowed: images, audio, videos (MP4, WebM, MOV), PDF, plain text.",
    attachmentTooLarge: "File is too large. Maximum size is {uploadFileMb} MB.",
    attachmentRejected: "{name}: {reason}",
    previewAttachment: "Preview",
    captionsUnavailable: "No captions available",
    downloadAttachment: "Download attachment",
    transcribeAudio: "Transcribe audio",
    transcribingAudio: "Transcribing...",
    audioTranscript: "Transcript",
    copyTranscript: "Copy transcript",
    transcriptCopied: "Transcript copied",
    audioTranscriptionFailed:
      "Could not transcribe this audio. Check your AI key and try again.",
    favorite: "Add to favorites",
    unfavorite: "Remove from favorites",
    pinEntry: "Pin entry",
    unpinEntry: "Unpin entry",
    pinUpdateFailed: "Failed to update pinned state",
    taskUpdateFailed: "Failed to update the task.",
    pinned: "Pinned",
    pinnedEntries: "Pinned entries",
    favorites: "Favorites",
    filterFavorites: "Show favorites only",
    archive: "Archive entry",
    unarchive: "Restore entry",
    archived: "Archived",
    activeEntries: "Active",
    filterArchived: "Filter archived entries",
    bulkArchive: "Archive",
    bulkUnarchive: "Unarchive",
    entryPermalink: "Open entry permalink",
    shareEntry: "Share entry",
    entryLinkCopied: "Entry link copied",
    moreActions: "More actions",
    useAsStartingPoint: "Use as a starting point",
    startFromEntryReplaceTitle: "Replace your draft?",
    startFromEntryReplaceMessage:
      "The new entry form already holds a draft. Starting from this entry replaces its text, title, tags, time and mood with this entry's text, tags and format, every task unticked.",
    startFromEntryReplaceConfirm: "Replace draft",
    writeReply: "Write a reply",
    writeReplyToEntry: "Write a reply to the entry of {date}",
    writeReplyToNumberedEntry: "Write a reply to entry {index} of {date}",
    replyReplaceMessage:
      "The new entry form already holds a draft. Writing a reply replaces its text, title, tags, time and mood with a short quote of this entry and a link to it, dated today.",
    dragToReorder: "Drag to reorder",
    history: "History",
    viewHistory: "View history",
    noRevisions: "No previous versions",
    revision: "Revision",
  },
  fr: {
    deleteEntryTitle: "Supprimer l'entrée",
    deleteEntryMessage:
      "Placer cette entrée dans la corbeille ? Vous pourrez l’y restaurer pendant 30 jours.",
    noEntriesFound: "Aucune entrée trouvée",
    entryWordCount_one: "{count} mot",
    entryWordCount_other: "{count} mots",
    entryReadingTimeMinutes: "{minutes} min de lecture",
    entryReadingTimeLessThanMinute: "<1 min de lecture",
    entryTemplate: "Modèle d'entrée",
    noEntryTemplate: "Choisir un modèle",
    saveEntryTemplate: "Enregistrer le modèle",
    deleteEntryTemplate: "Supprimer le modèle",
    backToSource: "Retour à l'entrée source",
    navigateToEntryOn: "Aller à l'entrée du {date}{index}",
    backlinks: "Rétroliens",
    backlinksCount_one: "{count} lien",
    backlinksCount_other: "{count} liens",
    entryNotFound: "Entrée non trouvée",
    entryNotFoundMessage:
      "Cette entrée a peut-être été supprimée, ou le lien n'est plus valide.",
    entryReferenceHint:
      'Astuce : Référencez d\'autres entrées en écrivant "[[yyyy-mm-dd]]" ou "[[yyyy-mm-dd#X]]" où X est l\'index de l\'entrée pour ce jour (« [[yyyy-mm-dd#X@auteur]] » pour l\'entrée d\'un coauteur dans un journal partagé), et mentionnez quelqu\'un avec « @nom »',
    highlightsTitle: "Moments forts",
    randomThought: "Pensée aléatoire",
    onThisDay: "Ce jour-là",
    yearsAgo_one: "Il y a {count} an",
    yearsAgo_other: "Il y a {count} ans",
    randomize: "Aléatoire",
    highlightsError: "Échec du chargement des moments forts",
    seeHighlights: "Voir les moments forts du jour",
    highlights: "Moments forts",
    noHighlights:
      "Pas encore de moments forts. Commencez à écrire des entrées pour les voir ici !",
    listen: "Écouter",
    stopListening: "Arrêter l'écoute",
    listenThisEntry: "Lire cette entrée",
    listenFromHere: "Lire à partir d'ici",
    bulkModeEnter: "Sélectionner",
    bulkModeExit: "Annuler la sélection",
    bulkSelected_one: "{count} sélectionnée",
    bulkSelected_other: "{count} sélectionnées",
    bulkDelete: "Supprimer",
    bulkMakePublic: "Rendre public",
    bulkMakePrivate: "Rendre privé",
    bulkRephrase: "Reformuler",
    bulkAddTags: "Ajouter des tags",
    bulkMove: "Déplacer vers le journal",
    bulkClearSelection: "Effacer",
    bulkSelectEntry: "Sélectionner cette entrée",
    bulkDeleteTitle: "Supprimer les entrées",
    bulkDeleteMessage_one: "Placer {count} entrée dans la corbeille ? Vous pourrez l'y restaurer pendant 30 jours.",
    bulkDeleteMessage_other: "Placer {count} entrées dans la corbeille ? Vous pourrez les y restaurer pendant 30 jours.",
    selectTags: "Sélectionner des tags...",
    attachFiles: "Joindre des fichiers",
    removeAttachmentNamed: "Supprimer la pièce jointe {name}",
    attachmentTypeNotAllowed:
      "Ce type de fichier n'est pas autorisé. Autorisés : images, audio, vidéos (MP4, WebM, MOV), PDF, texte brut.",
    attachmentTooLarge:
      "Le fichier est trop volumineux. Taille maximale : {uploadFileMb} Mo.",
    attachmentRejected: "{name} : {reason}",
    previewAttachment: "Aperçu",
    captionsUnavailable: "Aucun sous-titre disponible",
    downloadAttachment: "Télécharger la pièce jointe",
    transcribeAudio: "Transcrire l'audio",
    transcribingAudio: "Transcription...",
    audioTranscript: "Transcription",
    copyTranscript: "Copier la transcription",
    transcriptCopied: "Transcription copiée",
    audioTranscriptionFailed:
      "Impossible de transcrire cet audio. Vérifiez votre clé IA et réessayez.",
    favorite: "Ajouter aux favoris",
    unfavorite: "Retirer des favoris",
    pinEntry: "Épingler l'entrée",
    unpinEntry: "Désépingler l'entrée",
    pinUpdateFailed: "Échec de la mise à jour de l'épinglage",
    taskUpdateFailed: "Échec de la mise à jour de la tâche.",
    pinned: "Épinglée",
    pinnedEntries: "Entrées épinglées",
    favorites: "Favoris",
    filterFavorites: "Afficher les favoris uniquement",
    archive: "Archiver l'entrée",
    unarchive: "Restaurer l'entrée",
    archived: "Archivée",
    activeEntries: "Actives",
    filterArchived: "Filtrer les entrées archivées",
    bulkArchive: "Archiver",
    bulkUnarchive: "Désarchiver",
    entryPermalink: "Ouvrir le permalien de l'entrée",
    shareEntry: "Partager l'entrée",
    entryLinkCopied: "Lien de l'entrée copié",
    moreActions: "Plus d'actions",
    useAsStartingPoint: "Utiliser comme point de départ",
    startFromEntryReplaceTitle: "Remplacer votre brouillon ?",
    startFromEntryReplaceMessage:
      "Le formulaire de nouvelle entrée contient déjà un brouillon. Partir de cette entrée remplace son texte, son titre, ses tags, son heure et son humeur par le texte, les tags et le format de cette entrée, toutes les tâches décochées.",
    startFromEntryReplaceConfirm: "Remplacer le brouillon",
    writeReply: "Écrire une réponse",
    writeReplyToEntry: "Écrire une réponse à l'entrée du {date}",
    writeReplyToNumberedEntry: "Écrire une réponse à l'entrée {index} du {date}",
    replyReplaceMessage:
      "Le formulaire de nouvelle entrée contient déjà un brouillon. Écrire une réponse remplace son texte, son titre, ses tags, son heure et son humeur par une courte citation de cette entrée et un lien vers elle, à la date d'aujourd'hui.",
    dragToReorder: "Glisser pour réorganiser",
    history: "Historique",
    viewHistory: "Voir l'historique",
    noRevisions: "Aucune version précédente",
    revision: "Révision",
  },
  es: {
    deleteEntryTitle: "Eliminar la entrada",
    deleteEntryMessage: "¿Mover esta entrada a la papelera? Puedes restaurarla desde allí durante 30 días.",
    noEntriesFound: "No se encontraron entradas",
    entryWordCount_one: "{count} palabra",
    entryWordCount_other: "{count} palabras",
    entryReadingTimeMinutes: "{minutes} min de lectura",
    entryReadingTimeLessThanMinute: "<1 min de lectura",
    entryTemplate: "Plantilla de entrada",
    noEntryTemplate: "Elige una plantilla",
    saveEntryTemplate: "Guardar la plantilla",
    deleteEntryTemplate: "Eliminar la plantilla",
    backToSource: "Volver a la entrada de origen",
    navigateToEntryOn: "Ir a la entrada del {date}{index}",
    backlinks: "Enlaces entrantes",
    backlinksCount_one: "{count} enlace",
    backlinksCount_other: "{count} enlaces",
    entryNotFound: "Entrada no encontrada",
    entryNotFoundMessage: "Puede que esta entrada se haya eliminado, o que el enlace ya no sea válido.",
    entryReferenceHint:
      "Consejo: haz referencia a otras entradas escribiendo \"[[aaaa-mm-dd]]\" o \"[[aaaa-mm-dd#X]]\", donde X es el número de la entrada de ese día (\"[[aaaa-mm-dd#X@autor]]\" para la entrada de otra persona en un diario compartido), y menciona a alguien con \"@nombre\"",
    highlightsTitle: "Momentos destacados",
    randomThought: "Pensamiento al azar",
    onThisDay: "Un día como hoy",
    yearsAgo_one: "Hace {count} año",
    yearsAgo_other: "Hace {count} años",
    randomize: "Otro al azar",
    highlightsError: "No se pudieron cargar los momentos destacados",
    seeHighlights: "Ver los momentos destacados del día",
    highlights: "Momentos destacados",
    noHighlights: "Todavía no hay momentos destacados. ¡Empieza a escribir entradas para verlos aquí!",
    listen: "Escuchar",
    stopListening: "Dejar de escuchar",
    listenThisEntry: "Leer esta entrada",
    listenFromHere: "Leer desde aquí",
    bulkModeEnter: "Seleccionar",
    bulkModeExit: "Cancelar la selección",
    bulkSelected_one: "{count} seleccionada",
    bulkSelected_other: "{count} seleccionadas",
    bulkDelete: "Eliminar",
    bulkMakePublic: "Hacer públicas",
    bulkMakePrivate: "Hacer privadas",
    bulkRephrase: "Reformular",
    bulkAddTags: "Añadir etiquetas",
    bulkMove: "Mover a un diario",
    bulkClearSelection: "Borrar",
    bulkSelectEntry: "Seleccionar esta entrada",
    bulkDeleteTitle: "Eliminar las entradas",
    bulkDeleteMessage_one: "¿Mover {count} entrada a la papelera? Puedes restaurarla desde allí durante 30 días.",
    bulkDeleteMessage_other: "¿Mover {count} entradas a la papelera? Puedes restaurarlas desde allí durante 30 días.",
    selectTags: "Seleccionar etiquetas...",
    attachFiles: "Adjuntar archivos",
    removeAttachmentNamed: "Quitar el adjunto {name}",
    attachmentTypeNotAllowed:
      "Este tipo de archivo no está permitido. Se permiten: imágenes, audio, videos (MP4, WebM, MOV), PDF y texto sin formato.",
    attachmentTooLarge: "El archivo es demasiado grande. El tamaño máximo es {uploadFileMb} MB.",
    attachmentRejected: "{name}: {reason}",
    previewAttachment: "Vista previa",
    captionsUnavailable: "No hay subtítulos disponibles",
    downloadAttachment: "Descargar el adjunto",
    transcribeAudio: "Transcribir el audio",
    transcribingAudio: "Transcribiendo...",
    audioTranscript: "Transcripción",
    copyTranscript: "Copiar la transcripción",
    transcriptCopied: "Transcripción copiada",
    audioTranscriptionFailed: "No se pudo transcribir este audio. Revisa tu clave de IA y vuelve a intentarlo.",
    favorite: "Añadir a favoritas",
    unfavorite: "Quitar de favoritas",
    pinEntry: "Fijar la entrada",
    unpinEntry: "Desfijar la entrada",
    pinUpdateFailed: "No se pudo actualizar el estado de fijada",
    taskUpdateFailed: "No se pudo actualizar la tarea.",
    pinned: "Fijada",
    pinnedEntries: "Entradas fijadas",
    favorites: "Favoritas",
    filterFavorites: "Mostrar solo las favoritas",
    archive: "Archivar la entrada",
    unarchive: "Restaurar la entrada",
    archived: "Archivadas",
    activeEntries: "Activas",
    filterArchived: "Filtrar las entradas archivadas",
    bulkArchive: "Archivar",
    bulkUnarchive: "Desarchivar",
    entryPermalink: "Abrir el enlace permanente de la entrada",
    shareEntry: "Compartir la entrada",
    entryLinkCopied: "Enlace de la entrada copiado",
    moreActions: "Más acciones",
    useAsStartingPoint: "Usar como punto de partida",
    startFromEntryReplaceTitle: "¿Reemplazar tu borrador?",
    startFromEntryReplaceMessage:
      "El formulario de nueva entrada ya contiene un borrador. Empezar a partir de esta entrada reemplaza su texto, su título, sus etiquetas, su hora y su estado de ánimo por el texto, las etiquetas y el formato de esta entrada, con todas las tareas sin marcar.",
    startFromEntryReplaceConfirm: "Reemplazar el borrador",
    writeReply: "Escribir una respuesta",
    writeReplyToEntry: "Escribir una respuesta a la entrada del {date}",
    writeReplyToNumberedEntry: "Escribir una respuesta a la entrada {index} del {date}",
    replyReplaceMessage:
      "El formulario de nueva entrada ya contiene un borrador. Escribir una respuesta reemplaza su texto, su título, sus etiquetas, su hora y su estado de ánimo por una cita breve de esta entrada y un enlace a ella, con fecha de hoy.",
    dragToReorder: "Arrastrar para reordenar",
    history: "Historial",
    viewHistory: "Ver el historial",
    noRevisions: "No hay versiones anteriores",
    revision: "Versión",
  },
};
