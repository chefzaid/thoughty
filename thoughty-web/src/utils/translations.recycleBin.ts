import type { Language } from './translations';

export type RecycleBinTranslationKey =
  | 'recycleBin'
  | 'recycleBinOpenHint'
  | 'recycleBinTitle'
  | 'recycleBinIntro'
  | 'recycleBinBack'
  | 'recycleBinRestoreAll'
  | 'recycleBinEmpty'
  | 'recycleBinLoading'
  | 'recycleBinLoadError'
  | 'recycleBinRetry'
  | 'recycleBinEmptyState'
  | 'recycleBinCount'
  | 'recycleBinEntries_one'
  | 'recycleBinEntries_other'
  | 'recycleBinDaysLeft_one'
  | 'recycleBinDaysLeft_other'
  | 'recycleBinPurgeToday'
  | 'recycleBinFiles_one'
  | 'recycleBinFiles_other'
  | 'recycleBinDeletedOn'
  | 'recycleBinReturnsTo'
  | 'recycleBinReturnsToDefault'
  | 'recycleBinDefaultDiary'
  | 'recycleBinRestore'
  | 'recycleBinRestoreEntry'
  | 'recycleBinDeleteForever'
  | 'recycleBinDeleteEntry'
  | 'recycleBinDeleteTitle'
  | 'recycleBinDeleteMessage'
  | 'recycleBinEmptyTitle'
  | 'recycleBinEmptyMessage'
  | 'recycleBinRestored'
  | 'recycleBinMovedToDefault'
  | 'recycleBinDeleted'
  | 'recycleBinActionError'
  | 'recycleBinPagination'
  | 'recycleBinPage'
  | 'recycleBinPrevious'
  | 'recycleBinNext'
  | 'recycleBinMovedHere_one'
  | 'recycleBinMovedHere_other'
  | 'recycleBinUndo';

export const recycleBinTranslations: Record<Language, Record<RecycleBinTranslationKey, string>> = {
  en: {
    recycleBin: 'Recycle bin',
    recycleBinOpenHint: 'Restore or remove deleted entries',
    recycleBinTitle: 'Recycle bin',
    recycleBinIntro: 'Deleted entries stay here for {days} days with their history and files. After that they are removed for good.',
    recycleBinBack: 'Back to journal',
    recycleBinRestoreAll: 'Restore all',
    recycleBinEmpty: 'Empty recycle bin',
    recycleBinLoading: 'Opening the recycle bin…',
    recycleBinLoadError: 'The recycle bin could not be loaded.',
    recycleBinRetry: 'Try again',
    recycleBinEmptyState: 'The recycle bin is empty. Entries you delete wait here for {days} days.',
    recycleBinCount: '{entries} in the recycle bin',
    recycleBinEntries_one: '{count} entry',
    recycleBinEntries_other: '{count} entries',
    recycleBinDaysLeft_one: 'Removed for good in {count} day',
    recycleBinDaysLeft_other: 'Removed for good in {count} days',
    recycleBinPurgeToday: 'Removed for good today',
    recycleBinFiles_one: '{count} file',
    recycleBinFiles_other: '{count} files',
    recycleBinDeletedOn: 'Deleted {date}',
    recycleBinReturnsTo: 'Returns to {diary}',
    recycleBinReturnsToDefault: 'Its diary was deleted, so it returns to {diary}',
    recycleBinDefaultDiary: 'your default diary',
    recycleBinRestore: 'Restore',
    recycleBinRestoreEntry: 'Restore the entry of {date}',
    recycleBinDeleteForever: 'Delete forever',
    recycleBinDeleteEntry: 'Delete the entry of {date} forever',
    recycleBinDeleteTitle: 'Delete forever?',
    recycleBinDeleteMessage: 'The entry of {date} will be deleted with its history and files. This cannot be undone.',
    recycleBinEmptyTitle: 'Empty the recycle bin?',
    recycleBinEmptyMessage: '{entries} will be deleted with their history and files. This cannot be undone.',
    recycleBinRestored: '{entries} back in your journal.',
    recycleBinMovedToDefault: '{entries} went to {diary} because the diary they came from no longer exists.',
    recycleBinDeleted: '{entries} deleted for good.',
    recycleBinActionError: 'That did not work. Please try again.',
    recycleBinPagination: 'Recycle bin pages',
    recycleBinPage: 'Page {page} of {total}',
    recycleBinPrevious: 'Previous',
    recycleBinNext: 'Next',
    recycleBinMovedHere_one: 'Entry moved to the recycle bin',
    recycleBinMovedHere_other: '{count} entries moved to the recycle bin',
    recycleBinUndo: 'Undo',
  },
  fr: {
    recycleBin: 'Corbeille',
    recycleBinOpenHint: 'Restaurer ou supprimer les entrées effacées',
    recycleBinTitle: 'Corbeille',
    recycleBinIntro: 'Les entrées supprimées restent ici {days} jours avec leur historique et leurs fichiers. Ensuite, elles sont supprimées définitivement.',
    recycleBinBack: 'Retour au journal',
    recycleBinRestoreAll: 'Tout restaurer',
    recycleBinEmpty: 'Vider la corbeille',
    recycleBinLoading: 'Ouverture de la corbeille…',
    recycleBinLoadError: 'La corbeille n’a pas pu être chargée.',
    recycleBinRetry: 'Réessayer',
    recycleBinEmptyState: 'La corbeille est vide. Les entrées que vous supprimez y restent {days} jours.',
    recycleBinCount: '{entries} dans la corbeille',
    recycleBinEntries_one: '{count} entrée',
    recycleBinEntries_other: '{count} entrées',
    recycleBinDaysLeft_one: 'Supprimée définitivement dans {count} jour',
    recycleBinDaysLeft_other: 'Supprimée définitivement dans {count} jours',
    recycleBinPurgeToday: 'Supprimée définitivement aujourd’hui',
    recycleBinFiles_one: '{count} fichier',
    recycleBinFiles_other: '{count} fichiers',
    recycleBinDeletedOn: 'Supprimée le {date}',
    recycleBinReturnsTo: 'Retournera dans {diary}',
    recycleBinReturnsToDefault: 'Son journal a été supprimé : elle retournera dans {diary}',
    recycleBinDefaultDiary: 'votre journal par défaut',
    recycleBinRestore: 'Restaurer',
    recycleBinRestoreEntry: 'Restaurer l’entrée du {date}',
    recycleBinDeleteForever: 'Supprimer définitivement',
    recycleBinDeleteEntry: 'Supprimer définitivement l’entrée du {date}',
    recycleBinDeleteTitle: 'Supprimer définitivement ?',
    recycleBinDeleteMessage: 'L’entrée du {date} sera supprimée avec son historique et ses fichiers. Cette action est irréversible.',
    recycleBinEmptyTitle: 'Vider la corbeille ?',
    recycleBinEmptyMessage: '{entries} seront supprimées avec leur historique et leurs fichiers. Cette action est irréversible.',
    recycleBinRestored: '{entries} de retour dans votre journal.',
    recycleBinMovedToDefault: '{entries} dans {diary}, car leur journal d’origine n’existe plus.',
    recycleBinDeleted: '{entries} supprimées définitivement.',
    recycleBinActionError: 'L’opération a échoué. Veuillez réessayer.',
    recycleBinPagination: 'Pages de la corbeille',
    recycleBinPage: 'Page {page} sur {total}',
    recycleBinPrevious: 'Précédente',
    recycleBinNext: 'Suivante',
    recycleBinMovedHere_one: 'Entrée placée dans la corbeille',
    recycleBinMovedHere_other: '{count} entrées placées dans la corbeille',
    recycleBinUndo: 'Annuler',
  },
  es: {
    recycleBin: 'Papelera',
    recycleBinOpenHint: 'Restaurar o quitar las entradas eliminadas',
    recycleBinTitle: 'Papelera',
    recycleBinIntro:
      'Las entradas eliminadas se quedan aquí {days} días con su historial y sus archivos. Después se eliminan para siempre.',
    recycleBinBack: 'Volver al diario',
    recycleBinRestoreAll: 'Restaurar todo',
    recycleBinEmpty: 'Vaciar la papelera',
    recycleBinLoading: 'Abriendo la papelera…',
    recycleBinLoadError: 'No se pudo cargar la papelera.',
    recycleBinRetry: 'Volver a intentarlo',
    recycleBinEmptyState: 'La papelera está vacía. Las entradas que eliminas esperan aquí {days} días.',
    recycleBinCount: '{entries} en la papelera',
    recycleBinEntries_one: '{count} entrada',
    recycleBinEntries_other: '{count} entradas',
    recycleBinDaysLeft_one: 'Se elimina para siempre en {count} día',
    recycleBinDaysLeft_other: 'Se elimina para siempre en {count} días',
    recycleBinPurgeToday: 'Se elimina para siempre hoy',
    recycleBinFiles_one: '{count} archivo',
    recycleBinFiles_other: '{count} archivos',
    recycleBinDeletedOn: 'Eliminada el {date}',
    recycleBinReturnsTo: 'Vuelve a {diary}',
    recycleBinReturnsToDefault: 'Su diario se eliminó, así que vuelve a {diary}',
    recycleBinDefaultDiary: 'tu diario predeterminado',
    recycleBinRestore: 'Restaurar',
    recycleBinRestoreEntry: 'Restaurar la entrada del {date}',
    recycleBinDeleteForever: 'Eliminar para siempre',
    recycleBinDeleteEntry: 'Eliminar para siempre la entrada del {date}',
    recycleBinDeleteTitle: '¿Eliminar para siempre?',
    recycleBinDeleteMessage:
      'La entrada del {date} se eliminará con su historial y sus archivos. No se puede deshacer.',
    recycleBinEmptyTitle: '¿Vaciar la papelera?',
    recycleBinEmptyMessage: 'Se eliminará todo, con su historial y sus archivos: {entries}. No se puede deshacer.',
    recycleBinRestored: 'De vuelta en tu diario: {entries}.',
    recycleBinMovedToDefault: 'Movidas a {diary} porque su diario de origen ya no existe: {entries}.',
    recycleBinDeleted: 'Eliminadas para siempre: {entries}.',
    recycleBinActionError: 'No funcionó. Vuelve a intentarlo.',
    recycleBinPagination: 'Páginas de la papelera',
    recycleBinPage: 'Página {page} de {total}',
    recycleBinPrevious: 'Anterior',
    recycleBinNext: 'Siguiente',
    recycleBinMovedHere_one: 'Entrada movida a la papelera',
    recycleBinMovedHere_other: '{count} entradas movidas a la papelera',
    recycleBinUndo: 'Deshacer',
  },
};
