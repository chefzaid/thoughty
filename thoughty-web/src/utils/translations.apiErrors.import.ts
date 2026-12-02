import type { Language } from './translations';
import type { ApiErrorTranslationKey } from './translations.apiErrors';

/** The API error codes of file and app imports (`IMPORT_*`, `APP_IMPORT_IN_PROGRESS`). */
export type ImportApiErrorTranslationKey = Extract<ApiErrorTranslationKey, `apiError_IMPORT_${string}` | 'apiError_APP_IMPORT_IN_PROGRESS'>;

export const importApiErrorsTranslations: Record<Language, Record<ImportApiErrorTranslationKey, string>> = {
  en: {
    apiError_IMPORT_CONTENT_REQUIRED: 'The file to import is empty.',
    apiError_IMPORT_FILE_TOO_LARGE: 'This file is larger than the import limit.',
    apiError_IMPORT_TOO_MANY_ENTRIES: 'This file has more entries than one import allows. Split it and try again.',
    apiError_IMPORT_CSV_NOT_THOUGHTY:
      'This CSV file is not a Thoughty export: its first line is not the header Thoughty writes. Only Thoughty’s own CSV export can be imported.',
    apiError_IMPORT_CSV_INVALID: 'This CSV file is damaged: a quoted field never ends. Export it again from Thoughty.',
    apiError_IMPORT_ARCHIVE_INVALID: 'This file is not a ZIP archive Thoughty can read: it may be damaged, encrypted or compressed another way.',
    apiError_IMPORT_ARCHIVE_NOT_THOUGHTY: 'This ZIP file holds no Thoughty entry. Choose the Markdown archive (ZIP) Thoughty exported.',
    apiError_IMPORT_ARCHIVE_UNSAFE: 'This ZIP file holds a path that leads outside its folder, so it was not opened.',
    apiError_IMPORT_ARCHIVE_TOO_LARGE: 'This ZIP file holds too many files or unpacks to too much for one import. Export one diary at a time.',
    apiError_APP_IMPORT_IN_PROGRESS: 'These entries are already being imported.',
  },
  fr: {
    apiError_IMPORT_CONTENT_REQUIRED: 'Le fichier à importer est vide.',
    apiError_IMPORT_FILE_TOO_LARGE: 'Ce fichier dépasse la taille maximale d’import.',
    apiError_IMPORT_TOO_MANY_ENTRIES: 'Ce fichier contient plus d’entrées qu’un seul import ne le permet. Divisez-le et réessayez.',
    apiError_IMPORT_CSV_NOT_THOUGHTY:
      'Ce fichier CSV n’est pas un export Thoughty : sa première ligne n’est pas l’en-tête qu’écrit Thoughty. Seul l’export CSV de Thoughty peut être importé.',
    apiError_IMPORT_CSV_INVALID: 'Ce fichier CSV est endommagé : un champ entre guillemets ne se termine jamais. Exportez-le de nouveau depuis Thoughty.',
    apiError_IMPORT_ARCHIVE_INVALID: 'Ce fichier n’est pas une archive ZIP que Thoughty sait lire : elle est peut-être endommagée, chiffrée ou compressée autrement.',
    apiError_IMPORT_ARCHIVE_NOT_THOUGHTY: 'Ce fichier ZIP ne contient aucune entrée Thoughty. Choisissez l’archive Markdown (ZIP) exportée par Thoughty.',
    apiError_IMPORT_ARCHIVE_UNSAFE: 'Ce fichier ZIP contient un chemin qui sort de son dossier : il n’a pas été ouvert.',
    apiError_IMPORT_ARCHIVE_TOO_LARGE: 'Ce fichier ZIP contient trop de fichiers ou se décompresse en trop de données pour un seul import. Exportez un journal à la fois.',
    apiError_APP_IMPORT_IN_PROGRESS: 'Ces entrées sont déjà en cours d’import.',
  },
  es: {
    apiError_IMPORT_CONTENT_REQUIRED: 'El archivo que quieres importar está vacío.',
    apiError_IMPORT_FILE_TOO_LARGE: 'Este archivo supera el límite de importación.',
    apiError_IMPORT_TOO_MANY_ENTRIES:
      'Este archivo tiene más entradas de las que permite una importación. Divídelo y vuelve a intentarlo.',
    apiError_IMPORT_CSV_NOT_THOUGHTY:
      'Este archivo CSV no es una exportación de Thoughty: su primera línea no es el encabezado que escribe Thoughty. Solo se puede importar la exportación CSV de Thoughty.',
    apiError_IMPORT_CSV_INVALID:
      'Este archivo CSV está dañado: un campo entre comillas nunca se cierra. Vuelve a exportarlo desde Thoughty.',
    apiError_IMPORT_ARCHIVE_INVALID:
      'Este archivo no es un ZIP que Thoughty pueda leer: puede estar dañado, cifrado o comprimido de otra forma.',
    apiError_IMPORT_ARCHIVE_NOT_THOUGHTY:
      'Este archivo ZIP no contiene ninguna entrada de Thoughty. Elige el archivo Markdown (ZIP) que exportó Thoughty.',
    apiError_IMPORT_ARCHIVE_UNSAFE: 'Este archivo ZIP contiene una ruta que sale de su carpeta, así que no se abrió.',
    apiError_IMPORT_ARCHIVE_TOO_LARGE:
      'Este archivo ZIP contiene demasiados archivos o descomprimido ocupa demasiado para una importación. Exporta un diario cada vez.',
    apiError_APP_IMPORT_IN_PROGRESS: 'Estas entradas ya se están importando.',
  },
};
