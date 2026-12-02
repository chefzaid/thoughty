import type { Language } from './translations';

/** Journal import and export, the export format settings, downloading your data and deleting all entries. */
export type ImportExportTranslationKey =
  | "importExport"
  | "import"
  | "export"
  | "exportDescription"
  | "importDescription"
  | "downloadExport"
  | "includeVisibility"
  | "includeVisibilityShort"
  | "exportFormat"
  | "formatTxt"
  | "formatJson"
  | "formatMd"
  | "formatCsv"
  | "chooseFile"
  | "previewSummary"
  | "entriesFound"
  | "duplicatesFound"
  | "skipDuplicates"
  | "confirmImport"
  | "importing"
  | "importSuccess_one"
  | "importSuccess_other"
  | "importDuplicatesSkipped_one"
  | "importDuplicatesSkipped_other"
  | "importAlsoInLinked_one"
  | "importAlsoInLinked_other"
  | "importAlsoInSkipped_one"
  | "importAlsoInSkipped_other"
  | "importDiariesCreated_one"
  | "importDiariesCreated_other"
  | "importFileTypes"
  | "filesFound"
  | "importFilesAttached_one"
  | "importFilesAttached_other"
  | "importFilesSkipped_one"
  | "importFilesSkipped_other"
  | "importArchiveTooLarge"
  | "importError"
  | "exportSuccess"
  | "exportError"
  | "previewError"
  | "formatSettings"
  | "formatDescription"
  | "entrySeparator"
  | "sameDaySeparator"
  | "datePrefix"
  | "dateSuffix"
  | "dateFormat"
  | "tagOpenBracket"
  | "tagCloseBracket"
  | "tagSeparator"
  | "saveFormat"
  | "formatSaved"
  | "formatSaveError"
  | "dataPrivacy"
  | "downloadMyData"
  | "downloadMyDataDescription"
  | "downloading"
  | "downloadDataError"
  | "dangerZone"
  | "deleteAllDescription"
  | "deleteAllEntries"
  | "confirmDeleteAll"
  | "deleteAllSuccess"
  | "deleteAllError"
  | "deleting";

export const importExportTranslations: Record<Language, Record<ImportExportTranslationKey, string>> = {
  en: {
    importExport: "Import/Export",
    import: "Import",
    export: "Export",
    exportDescription:
      "Download all journal entries from {diaryName} in the format of your choice.",
    importDescription: "Upload a file to import entries into {diaryName}.",
    downloadExport: "Download",
    includeVisibility: "Include visibility (public/private) in export",
    includeVisibilityShort: "Include visibility",
    exportFormat: "Format",
    formatTxt: "Text (.txt)",
    formatJson: "JSON (.json)",
    formatMd: "Markdown (.md)",
    formatCsv: "CSV (.csv)",
    chooseFile: "Choose File",
    previewSummary: "Preview Summary",
    entriesFound: "entries found",
    duplicatesFound: "duplicates found",
    skipDuplicates: "Skip duplicate entries",
    confirmImport: "Import Entries",
    importing: "Importing...",
    importSuccess_one: "Successfully imported {count} entry ({skipped})",
    importSuccess_other: "Successfully imported {count} entries ({skipped})",
    importDuplicatesSkipped_one: "{count} duplicate skipped",
    importDuplicatesSkipped_other: "{count} duplicates skipped",
    importAlsoInLinked_one: "{count} link to another diary restored.",
    importAlsoInLinked_other: "{count} links to other diaries restored.",
    importAlsoInSkipped_one: "{count} link to another diary was left out: the entry’s own diary, a locked diary, your memoir’s, one you cannot write in, or past 10.",
    importAlsoInSkipped_other: "{count} links to other diaries were left out: the entry’s own diary, a locked diary, your memoir’s, one you cannot write in, or past 10.",
    importDiariesCreated_one: "New diary: {names}.",
    importDiariesCreated_other: "New diaries: {names}.",
    importFileTypes:
      "Text, JSON or Markdown files, Thoughty’s CSV export, and Thoughty’s Markdown archive (ZIP, up to {importArchiveMb}\u00a0MB), whose attachments come back with their entries.",
    filesFound: "files to attach",
    importFilesAttached_one: "{count} file attached again.",
    importFilesAttached_other: "{count} files attached again.",
    importFilesSkipped_one: "{count} file was left out: a type Thoughty does not keep, over the size limit for its type, or a video that is not one.",
    importFilesSkipped_other: "{count} files were left out: a type Thoughty does not keep, over the size limit for their type, or a video that is not one.",
    importArchiveTooLarge: "This ZIP file is larger than {importArchiveMb} MB, the most an archive import takes. Export one diary at a time.",
    importError: "Failed to import entries",
    exportSuccess: "Export downloaded successfully",
    exportError: "Failed to export entries",
    previewError: "Failed to preview file",
    formatSettings: "Format Settings",
    formatDescription: "Customize the text file format for import and export.",
    entrySeparator: "Entry Separator",
    sameDaySeparator: "Same Day Separator",
    datePrefix: "Date Prefix",
    dateSuffix: "Date Suffix",
    dateFormat: "Date Format",
    tagOpenBracket: "Tag Open Bracket",
    tagCloseBracket: "Tag Close Bracket",
    tagSeparator: "Tag Separator",
    saveFormat: "Save Format Settings",
    formatSaved: "Format settings saved",
    formatSaveError: "Failed to save format settings",
    dataPrivacy: "Privacy",
    downloadMyData: "Download My Data",
    downloadMyDataDescription: "Download all your data as a JSON file (GDPR)",
    downloading: "Downloading...",
    downloadDataError: "Failed to download data. Please try again.",
    dangerZone: "Danger Zone",
    deleteAllDescription:
      "Move all entries from {diaryName} to the recycle bin. You can restore them from there for 30 days, then they are removed for good.",
    deleteAllEntries: "Delete All Entries",
    confirmDeleteAll: "Yes, Delete Everything",
    deleteAllSuccess: "All entries were moved to the recycle bin for 30 days",
    deleteAllError: "Failed to delete entries",
    deleting: "Deleting...",
  },
  fr: {
    importExport: "Import/Export",
    import: "Importer",
    export: "Exporter",
    exportDescription:
      "Téléchargez toutes les entrées de {diaryName} au format de votre choix.",
    importDescription:
      "Téléversez un fichier pour importer des entrées dans {diaryName}.",
    downloadExport: "Télécharger",
    includeVisibility: "Inclure la visibilité (public/privé) dans l'export",
    includeVisibilityShort: "Inclure la visibilité",
    exportFormat: "Format",
    formatTxt: "Texte (.txt)",
    formatJson: "JSON (.json)",
    formatMd: "Markdown (.md)",
    formatCsv: "CSV (.csv)",
    chooseFile: "Choisir un fichier",
    previewSummary: "Aperçu",
    entriesFound: "entrées trouvées",
    duplicatesFound: "doublons trouvés",
    skipDuplicates: "Ignorer les entrées en double",
    confirmImport: "Importer les entrées",
    importing: "Importation...",
    importSuccess_one: "{count} entrée importée avec succès ({skipped})",
    importSuccess_other: "{count} entrées importées avec succès ({skipped})",
    importDuplicatesSkipped_one: "{count} doublon ignoré",
    importDuplicatesSkipped_other: "{count} doublons ignorés",
    importAlsoInLinked_one: "{count} lien vers un autre journal rétabli.",
    importAlsoInLinked_other: "{count} liens vers d’autres journaux rétablis.",
    importAlsoInSkipped_one: "{count} lien vers un autre journal a été ignoré : le journal de l’entrée, un journal verrouillé, celui de vos mémoires, un journal où vous ne pouvez pas écrire, ou au-delà de 10.",
    importAlsoInSkipped_other: "{count} liens vers d’autres journaux ont été ignorés : le journal de l’entrée, un journal verrouillé, celui de vos mémoires, un journal où vous ne pouvez pas écrire, ou au-delà de 10.",
    importDiariesCreated_one: "Nouveau journal : {names}.",
    importDiariesCreated_other: "Nouveaux journaux : {names}.",
    importFileTypes:
      "Fichiers texte, JSON ou Markdown, l’export CSV de Thoughty et l’archive Markdown de Thoughty (ZIP, jusqu’à {importArchiveMb}\u00a0Mo), dont les pièces jointes reviennent avec leurs entrées.",
    filesFound: "fichiers à joindre",
    importFilesAttached_one: "{count} fichier joint de nouveau.",
    importFilesAttached_other: "{count} fichiers joints de nouveau.",
    importFilesSkipped_one: "{count} fichier a été laissé de côté : un type que Thoughty ne garde pas, au-delà de la taille maximale de son type, ou une vidéo qui n’en est pas une.",
    importFilesSkipped_other: "{count} fichiers ont été laissés de côté : un type que Thoughty ne garde pas, au-delà de la taille maximale de leur type, ou une vidéo qui n’en est pas une.",
    importArchiveTooLarge: "Ce fichier ZIP dépasse {importArchiveMb} Mo, le maximum d’un import d’archive. Exportez un journal à la fois.",
    importError: "Échec de l'importation des entrées",
    exportSuccess: "Export téléchargé avec succès",
    exportError: "Échec de l'exportation des entrées",
    previewError: "Échec de l'aperçu du fichier",
    formatSettings: "Paramètres de format",
    formatDescription:
      "Personnalisez le format du fichier texte pour l'import et l'export.",
    entrySeparator: "Séparateur d'entrées",
    sameDaySeparator: "Séparateur du même jour",
    datePrefix: "Préfixe de date",
    dateSuffix: "Suffixe de date",
    dateFormat: "Format de date",
    tagOpenBracket: "Crochet ouvrant de tag",
    tagCloseBracket: "Crochet fermant de tag",
    tagSeparator: "Séparateur de tags",
    saveFormat: "Enregistrer les paramètres",
    formatSaved: "Paramètres de format enregistrés",
    formatSaveError: "Échec de l'enregistrement des paramètres",
    dataPrivacy: "Confidentialité",
    downloadMyData: "Télécharger mes données",
    downloadMyDataDescription:
      "Téléchargez toutes vos données au format JSON (RGPD)",
    downloading: "Téléchargement...",
    downloadDataError: "Échec du téléchargement. Veuillez réessayer.",
    dangerZone: "Zone de danger",
    deleteAllDescription:
      "Placer toutes les entrées de {diaryName} dans la corbeille. Vous pourrez les y restaurer pendant 30 jours, puis elles seront supprimées définitivement.",
    deleteAllEntries: "Supprimer toutes les entrées",
    confirmDeleteAll: "Oui, tout supprimer",
    deleteAllSuccess: "Toutes les entrées sont dans la corbeille pour 30 jours",
    deleteAllError: "Échec de la suppression des entrées",
    deleting: "Suppression...",
  },
  es: {
    importExport: "Importar/Exportar",
    import: "Importar",
    export: "Exportar",
    exportDescription: "Descarga todas las entradas de {diaryName} en el formato que elijas.",
    importDescription: "Sube un archivo para importar entradas en {diaryName}.",
    downloadExport: "Descargar",
    includeVisibility: "Incluir la visibilidad (pública/privada) en la exportación",
    includeVisibilityShort: "Incluir la visibilidad",
    exportFormat: "Formato",
    formatTxt: "Texto (.txt)",
    formatJson: "JSON (.json)",
    formatMd: "Markdown (.md)",
    formatCsv: "CSV (.csv)",
    chooseFile: "Elegir un archivo",
    previewSummary: "Resumen de la vista previa",
    entriesFound: "entradas encontradas",
    duplicatesFound: "duplicados encontrados",
    skipDuplicates: "Omitir las entradas duplicadas",
    confirmImport: "Importar las entradas",
    importing: "Importando...",
    importSuccess_one: "Se importó {count} entrada ({skipped})",
    importSuccess_other: "Se importaron {count} entradas ({skipped})",
    importDuplicatesSkipped_one: "{count} duplicado omitido",
    importDuplicatesSkipped_other: "{count} duplicados omitidos",
    importAlsoInLinked_one: "Se restauró {count} enlace a otro diario.",
    importAlsoInLinked_other: "Se restauraron {count} enlaces a otros diarios.",
    importAlsoInSkipped_one:
      "Se dejó fuera {count} enlace a otro diario: el propio diario de la entrada, un diario bloqueado, el de tus memorias, uno en el que no puedes escribir, o más allá de 10.",
    importAlsoInSkipped_other:
      "Se dejaron fuera {count} enlaces a otros diarios: el propio diario de la entrada, un diario bloqueado, el de tus memorias, uno en el que no puedes escribir, o más allá de 10.",
    importDiariesCreated_one: "Diario nuevo: {names}.",
    importDiariesCreated_other: "Diarios nuevos: {names}.",
    importFileTypes:
      "Archivos de texto, JSON o Markdown, la exportación CSV de Thoughty y el archivo Markdown de Thoughty (ZIP, hasta {importArchiveMb} MB), cuyos adjuntos vuelven con sus entradas.",
    filesFound: "archivos que adjuntar",
    importFilesAttached_one: "Se volvió a adjuntar {count} archivo.",
    importFilesAttached_other: "Se volvieron a adjuntar {count} archivos.",
    importFilesSkipped_one:
      "Se dejó fuera {count} archivo: un tipo que Thoughty no guarda, que supera el límite de tamaño de su tipo, o un video que no lo es.",
    importFilesSkipped_other:
      "Se dejaron fuera {count} archivos: un tipo que Thoughty no guarda, que supera el límite de tamaño de su tipo, o un video que no lo es.",
    importArchiveTooLarge:
      "Este archivo ZIP supera los {importArchiveMb} MB, el máximo que admite una importación de archivo. Exporta un diario cada vez.",
    importError: "No se pudieron importar las entradas",
    exportSuccess: "Exportación descargada",
    exportError: "No se pudieron exportar las entradas",
    previewError: "No se pudo mostrar la vista previa del archivo",
    formatSettings: "Configuración del formato",
    formatDescription: "Personaliza el formato de los archivos de texto para importar y exportar.",
    entrySeparator: "Separador de entradas",
    sameDaySeparator: "Separador del mismo día",
    datePrefix: "Prefijo de la fecha",
    dateSuffix: "Sufijo de la fecha",
    dateFormat: "Formato de la fecha",
    tagOpenBracket: "Corchete de apertura de etiqueta",
    tagCloseBracket: "Corchete de cierre de etiqueta",
    tagSeparator: "Separador de etiquetas",
    saveFormat: "Guardar la configuración del formato",
    formatSaved: "Configuración del formato guardada",
    formatSaveError: "No se pudo guardar la configuración del formato",
    dataPrivacy: "Privacidad",
    downloadMyData: "Descargar mis datos",
    downloadMyDataDescription: "Descarga todos tus datos en un archivo JSON (RGPD)",
    downloading: "Descargando...",
    downloadDataError: "No se pudieron descargar los datos. Vuelve a intentarlo.",
    dangerZone: "Zona de peligro",
    deleteAllDescription:
      "Mueve todas las entradas de {diaryName} a la papelera. Puedes restaurarlas desde allí durante 30 días; después se eliminan para siempre.",
    deleteAllEntries: "Eliminar todas las entradas",
    confirmDeleteAll: "Sí, eliminarlo todo",
    deleteAllSuccess: "Todas las entradas se movieron a la papelera durante 30 días",
    deleteAllError: "No se pudieron eliminar las entradas",
    deleting: "Eliminando...",
  },
};
