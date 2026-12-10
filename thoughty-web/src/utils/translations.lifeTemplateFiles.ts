import type { Language } from './translations';

/** Life tracking's template files: a setup saved by name without values to share, and a file applied (ADR 0029). */
export type LifeTemplateFilesTranslationKey =
  | 'lifeTemplateFilesTitle'
  | 'lifeTemplateFilesHint'
  | 'lifeTemplateFileOf'
  | 'lifeTemplateFileEverything'
  | 'lifeTemplateFileDownload'
  | 'lifeTemplateFileDownloaded'
  | 'lifeTemplateFileImport'
  | 'lifeTemplateFileInvalid'
  | 'lifeTemplateFileFailed'
  | 'lifeTemplateFileImportFailed'
  | 'lifeReadyLog'
  | 'lifeReadyLogAdd'
  | 'lifeReadyLogHint'
  | 'lifeReadyLogKept';

export const lifeTemplateFilesTranslations: Record<Language, Record<LifeTemplateFilesTranslationKey, string>> = {
  en: {
    lifeTemplateFilesTitle: 'Template files',
    lifeTemplateFilesHint: 'Save an area, or your whole setup, as a file of its sub-areas, metrics and logs, without any value or item, to share with someone. A file you are given adds what you do not have yet, by name, as a template does, and you can take it back while it is still empty.',
    lifeTemplateFileOf: 'Save as a file',
    lifeTemplateFileEverything: 'Every tracked area',
    lifeTemplateFileDownload: 'Download the template file',
    lifeTemplateFileDownloaded: 'The template file is downloaded.',
    lifeTemplateFileImport: 'Add from a template file',
    lifeTemplateFileInvalid: 'This is not a Thoughty template file.',
    lifeTemplateFileFailed: 'The template file could not be made. Try again.',
    lifeTemplateFileImportFailed: 'The template file could not be added. Try again.',
    lifeReadyLog: 'Or start from a ready-made log',
    lifeReadyLogAdd: 'Add this log',
    lifeReadyLogHint: 'Its fields: {fields}. Add or change them after.',
    lifeReadyLogKept: 'You already have a log named {name} in this area.',
  },
  fr: {
    lifeTemplateFilesTitle: 'Fichiers modèles',
    lifeTemplateFilesHint: 'Enregistrez un domaine, ou toute votre configuration, dans un fichier de ses sous-domaines, indicateurs et carnets, sans aucune valeur ni élément, pour le partager. Un fichier reçu ajoute ce que vous n’avez pas encore, par nom, comme un modèle, et vous pouvez l’annuler tant qu’il est vide.',
    lifeTemplateFileOf: 'Enregistrer dans un fichier',
    lifeTemplateFileEverything: 'Tous les domaines suivis',
    lifeTemplateFileDownload: 'Télécharger le fichier modèle',
    lifeTemplateFileDownloaded: 'Le fichier modèle est téléchargé.',
    lifeTemplateFileImport: 'Ajouter depuis un fichier modèle',
    lifeTemplateFileInvalid: 'Ce n’est pas un fichier modèle Thoughty.',
    lifeTemplateFileFailed: 'Le fichier modèle n’a pas pu être créé. Réessayez.',
    lifeTemplateFileImportFailed: 'Le fichier modèle n’a pas pu être ajouté. Réessayez.',
    lifeReadyLog: 'Ou partez d’un carnet tout prêt',
    lifeReadyLogAdd: 'Ajouter ce carnet',
    lifeReadyLogHint: 'Ses champs : {fields}. Ajoutez-en ou modifiez-les ensuite.',
    lifeReadyLogKept: 'Vous avez déjà un carnet nommé {name} dans ce domaine.',
  },
  es: {
    lifeTemplateFilesTitle: 'Archivos de plantilla',
    lifeTemplateFilesHint: 'Guarda un ámbito, o toda tu configuración, en un archivo con sus subámbitos, indicadores y registros, sin ningún valor ni elemento, para compartirlo. Un archivo que recibas añade lo que aún no tienes, por nombre, como una plantilla, y puedes deshacerlo mientras siga vacío.',
    lifeTemplateFileOf: 'Guardar en un archivo',
    lifeTemplateFileEverything: 'Todos los ámbitos seguidos',
    lifeTemplateFileDownload: 'Descargar el archivo de plantilla',
    lifeTemplateFileDownloaded: 'El archivo de plantilla se ha descargado.',
    lifeTemplateFileImport: 'Añadir desde un archivo de plantilla',
    lifeTemplateFileInvalid: 'Esto no es un archivo de plantilla de Thoughty.',
    lifeTemplateFileFailed: 'No se pudo crear el archivo de plantilla. Inténtalo de nuevo.',
    lifeTemplateFileImportFailed: 'No se pudo añadir el archivo de plantilla. Inténtalo de nuevo.',
    lifeReadyLog: 'O empieza con un registro ya preparado',
    lifeReadyLogAdd: 'Añadir este registro',
    lifeReadyLogHint: 'Sus campos: {fields}. Añade o cambia campos después.',
    lifeReadyLogKept: 'Ya tienes un registro llamado {name} en este ámbito.',
  },
};
