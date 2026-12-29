import type { Language } from './translations';

/** Life tracking (Life ERP, ADR 0029): its Profile switch, the areas of life and their sub-areas, and what all its pages share. */
export type LifeTranslationKey =
  | 'lifeTrackingSetting'
  | 'lifeTrackingSettingDescription'
  | 'lifeTitle'
  | 'lifeIntro'
  | 'lifeLoading'
  | 'lifeLoadFailed'
  | 'lifeRetry'
  | 'lifeSaveFailed'
  | 'lifeDeleteFailed'
  | 'lifeReorderFailed'
  | 'lifeEdit'
  | 'lifeEditNamed'
  | 'lifeRename'
  | 'lifeRenameNamed'
  | 'lifeArchive'
  | 'lifeArchiveNamed'
  | 'lifeRestore'
  | 'lifeRestoreNamed'
  | 'lifeDelete'
  | 'lifeDeleteNamed'
  | 'lifeMoveHandle'
  | 'lifeMoveHelp'
  | 'lifeMoved'
  | 'lifeAreas'
  | 'lifeAreasEmpty'
  | 'lifeAllAreas'
  | 'lifeAreaLimit'
  | 'lifeAreaMissing'
  | 'lifeAreaAddTitle'
  | 'lifeAreaEditTitle'
  | 'lifeAreaName'
  | 'lifeAreaNamePlaceholder'
  | 'lifeAreaNameRequired'
  | 'lifeAreaIcon'
  | 'lifeAreaUseColor'
  | 'lifeAreaColor'
  | 'lifeAreaDescription'
  | 'lifeAreaDescriptionPlaceholder'
  | 'lifeAreaSensitive'
  | 'lifeAreaSensitiveHelp'
  | 'lifeAreaSensitiveBadge'
  | 'lifeAreaSensitiveNote'
  | 'lifeAreaAdd'
  | 'lifeAreaAdded'
  | 'lifeAreaSaved'
  | 'lifeAreaArchived'
  | 'lifeAreaRestored'
  | 'lifeAreaDeleted'
  | 'lifeAreaDeleteTitle'
  | 'lifeAreaDeleteMessage'
  | 'lifeAreaArchivedNote'
  | 'lifeArchivedAreas'
  | 'lifeArchivedAreasHelp'
  | 'lifeMetricCount_one'
  | 'lifeMetricCount_other'
  | 'lifeSubAreas'
  | 'lifeSubAreasHelp'
  | 'lifeSubAreaName'
  | 'lifeSubAreaNameRequired'
  | 'lifeSubAreaAdd'
  | 'lifeSubAreaAdded'
  | 'lifeSubAreaSaved'
  | 'lifeSubAreaDeleted'
  | 'lifeSubAreaDeleteTitle'
  | 'lifeSubAreaDeleteMessage'
  | 'lifeSubAreaLimit';

export const lifeTranslations: Record<Language, Record<LifeTranslationKey, string>> = {
  en: {
    lifeTrackingSetting: 'Life tracking',
    lifeTrackingSettingDescription: 'Track the areas of your life (health, work, friends…) with your own ratings and numbers each month or year. Turning it off hides it and keeps what you recorded.',
    lifeTitle: 'Life tracking',
    lifeIntro: 'Your areas of life, each with the ratings and numbers you choose to track.',
    lifeLoading: 'Loading…',
    lifeLoadFailed: 'Life tracking could not be loaded.',
    lifeRetry: 'Try again',
    lifeSaveFailed: 'This could not be saved. Try again.',
    lifeDeleteFailed: 'This could not be deleted. Try again.',
    lifeReorderFailed: 'The new order could not be saved. Try again.',
    lifeEdit: 'Edit',
    lifeEditNamed: 'Edit {name}',
    lifeRename: 'Rename',
    lifeRenameNamed: 'Rename {name}',
    lifeArchive: 'Archive',
    lifeArchiveNamed: 'Archive {name}',
    lifeRestore: 'Restore',
    lifeRestoreNamed: 'Restore {name}',
    lifeDelete: 'Delete',
    lifeDeleteNamed: 'Delete {name}',
    lifeMoveHandle: 'Move {name}',
    lifeMoveHelp: 'Use the up and down arrow keys to move it in the list.',
    lifeMoved: '{name} moved to position {position} of {count}.',
    lifeAreas: 'Areas',
    lifeAreasEmpty: 'No areas yet. Add one, such as Health, Work or Friends, then the ratings and numbers to track in it.',
    lifeAllAreas: 'All areas',
    lifeAreaLimit: 'You have {limit} areas, the most you can have.',
    lifeAreaMissing: 'This area does not exist, or it was deleted.',
    lifeAreaAddTitle: 'Add an area',
    lifeAreaEditTitle: 'Edit {name}',
    lifeAreaName: 'Name',
    lifeAreaNamePlaceholder: 'Health',
    lifeAreaNameRequired: 'Give the area a name.',
    lifeAreaIcon: 'Emoji',
    lifeAreaUseColor: 'Accent colour',
    lifeAreaColor: 'Colour',
    lifeAreaDescription: 'Description',
    lifeAreaDescriptionPlaceholder: 'What this area covers',
    lifeAreaSensitive: 'Sensitive area',
    lifeAreaSensitiveHelp: 'Left off dashboards and the year in review; its values still blur with the privacy blur.',
    lifeAreaSensitiveBadge: 'Sensitive',
    lifeAreaSensitiveNote: 'Sensitive area: left off dashboards and the year in review.',
    lifeAreaAdd: 'Add area',
    lifeAreaAdded: '{name} added.',
    lifeAreaSaved: '{name} saved.',
    lifeAreaArchived: '{name} archived.',
    lifeAreaRestored: '{name} restored.',
    lifeAreaDeleted: '{name} deleted.',
    lifeAreaDeleteTitle: 'Delete {name}?',
    lifeAreaDeleteMessage: 'Its sub-areas, metrics and every value recorded in it are deleted for good. Archive it instead to keep them.',
    lifeAreaArchivedNote: 'This area is archived. Its metrics and values are kept; restore it from the list of areas to show it with the others again.',
    lifeArchivedAreas: 'Archived areas',
    lifeArchivedAreasHelp: 'Kept with their metrics and values, out of the way.',
    lifeMetricCount_one: '{count} metric',
    lifeMetricCount_other: '{count} metrics',
    lifeSubAreas: 'Sub-areas',
    lifeSubAreasHelp: 'Group the area’s metrics, such as Dating, Friends and Family in Socials.',
    lifeSubAreaName: 'Sub-area name',
    lifeSubAreaNameRequired: 'Give the sub-area a name.',
    lifeSubAreaAdd: 'Add sub-area',
    lifeSubAreaAdded: '{name} added.',
    lifeSubAreaSaved: '{name} saved.',
    lifeSubAreaDeleted: '{name} deleted.',
    lifeSubAreaDeleteTitle: 'Delete {name}?',
    lifeSubAreaDeleteMessage: 'Its metrics and their values stay in the area, without a sub-area.',
    lifeSubAreaLimit: 'This area has {limit} sub-areas, the most it can have.',
  },
  fr: {
    lifeTrackingSetting: 'Suivi de vie',
    lifeTrackingSettingDescription: 'Suivez les domaines de votre vie (santé, travail, amis…) avec vos propres notes et chiffres chaque mois ou chaque année. Le désactiver le masque et garde ce que vous avez saisi.',
    lifeTitle: 'Suivi de vie',
    lifeIntro: 'Les domaines de votre vie, chacun avec les notes et les chiffres que vous choisissez de suivre.',
    lifeLoading: 'Chargement…',
    lifeLoadFailed: 'Le suivi de vie n’a pas pu être chargé.',
    lifeRetry: 'Réessayer',
    lifeSaveFailed: 'L’enregistrement a échoué. Réessayez.',
    lifeDeleteFailed: 'La suppression a échoué. Réessayez.',
    lifeReorderFailed: 'Le nouvel ordre n’a pas pu être enregistré. Réessayez.',
    lifeEdit: 'Modifier',
    lifeEditNamed: 'Modifier {name}',
    lifeRename: 'Renommer',
    lifeRenameNamed: 'Renommer {name}',
    lifeArchive: 'Archiver',
    lifeArchiveNamed: 'Archiver {name}',
    lifeRestore: 'Restaurer',
    lifeRestoreNamed: 'Restaurer {name}',
    lifeDelete: 'Supprimer',
    lifeDeleteNamed: 'Supprimer {name}',
    lifeMoveHandle: 'Déplacer {name}',
    lifeMoveHelp: 'Utilisez les flèches haut et bas pour le déplacer dans la liste.',
    lifeMoved: '{name} déplacé en position {position} sur {count}.',
    lifeAreas: 'Domaines',
    lifeAreasEmpty: 'Aucun domaine pour l’instant. Ajoutez-en un, comme Santé, Travail ou Amis, puis les notes et les chiffres à y suivre.',
    lifeAllAreas: 'Tous les domaines',
    lifeAreaLimit: 'Vous avez {limit} domaines, le maximum possible.',
    lifeAreaMissing: 'Ce domaine n’existe pas, ou il a été supprimé.',
    lifeAreaAddTitle: 'Ajouter un domaine',
    lifeAreaEditTitle: 'Modifier {name}',
    lifeAreaName: 'Nom',
    lifeAreaNamePlaceholder: 'Santé',
    lifeAreaNameRequired: 'Donnez un nom au domaine.',
    lifeAreaIcon: 'Emoji',
    lifeAreaUseColor: 'Couleur d’accent',
    lifeAreaColor: 'Couleur',
    lifeAreaDescription: 'Description',
    lifeAreaDescriptionPlaceholder: 'Ce que couvre ce domaine',
    lifeAreaSensitive: 'Domaine sensible',
    lifeAreaSensitiveHelp: 'Laissé hors des tableaux de bord et de l’année en revue ; ses valeurs restent floutées par le flou de confidentialité.',
    lifeAreaSensitiveBadge: 'Sensible',
    lifeAreaSensitiveNote: 'Domaine sensible : laissé hors des tableaux de bord et de l’année en revue.',
    lifeAreaAdd: 'Ajouter le domaine',
    lifeAreaAdded: '{name} ajouté.',
    lifeAreaSaved: '{name} enregistré.',
    lifeAreaArchived: '{name} archivé.',
    lifeAreaRestored: '{name} restauré.',
    lifeAreaDeleted: '{name} supprimé.',
    lifeAreaDeleteTitle: 'Supprimer {name} ?',
    lifeAreaDeleteMessage: 'Ses sous-domaines, ses indicateurs et toutes les valeurs saisies sont supprimés définitivement. Archivez-le plutôt pour les garder.',
    lifeAreaArchivedNote: 'Ce domaine est archivé. Ses indicateurs et ses valeurs sont conservés ; restaurez-le depuis la liste des domaines pour l’afficher de nouveau avec les autres.',
    lifeArchivedAreas: 'Domaines archivés',
    lifeArchivedAreasHelp: 'Conservés avec leurs indicateurs et leurs valeurs, à l’écart.',
    lifeMetricCount_one: '{count} indicateur',
    lifeMetricCount_other: '{count} indicateurs',
    lifeSubAreas: 'Sous-domaines',
    lifeSubAreasHelp: 'Regroupez les indicateurs du domaine, comme Rencontres, Amis et Famille dans Vie sociale.',
    lifeSubAreaName: 'Nom du sous-domaine',
    lifeSubAreaNameRequired: 'Donnez un nom au sous-domaine.',
    lifeSubAreaAdd: 'Ajouter le sous-domaine',
    lifeSubAreaAdded: '{name} ajouté.',
    lifeSubAreaSaved: '{name} enregistré.',
    lifeSubAreaDeleted: '{name} supprimé.',
    lifeSubAreaDeleteTitle: 'Supprimer {name} ?',
    lifeSubAreaDeleteMessage: 'Ses indicateurs et leurs valeurs restent dans le domaine, sans sous-domaine.',
    lifeSubAreaLimit: 'Ce domaine a {limit} sous-domaines, le maximum possible.',
  },
  es: {
    lifeTrackingSetting: 'Seguimiento vital',
    lifeTrackingSettingDescription: 'Sigue los ámbitos de tu vida (salud, trabajo, amigos…) con tus propias puntuaciones y cifras cada mes o cada año. Desactivarlo lo oculta y conserva lo que registraste.',
    lifeTitle: 'Seguimiento vital',
    lifeIntro: 'Los ámbitos de tu vida, cada uno con las puntuaciones y cifras que eliges seguir.',
    lifeLoading: 'Cargando…',
    lifeLoadFailed: 'No se pudo cargar el seguimiento vital.',
    lifeRetry: 'Reintentar',
    lifeSaveFailed: 'No se pudo guardar. Inténtalo de nuevo.',
    lifeDeleteFailed: 'No se pudo eliminar. Inténtalo de nuevo.',
    lifeReorderFailed: 'No se pudo guardar el nuevo orden. Inténtalo de nuevo.',
    lifeEdit: 'Editar',
    lifeEditNamed: 'Editar {name}',
    lifeRename: 'Renombrar',
    lifeRenameNamed: 'Renombrar {name}',
    lifeArchive: 'Archivar',
    lifeArchiveNamed: 'Archivar {name}',
    lifeRestore: 'Restaurar',
    lifeRestoreNamed: 'Restaurar {name}',
    lifeDelete: 'Eliminar',
    lifeDeleteNamed: 'Eliminar {name}',
    lifeMoveHandle: 'Mover {name}',
    lifeMoveHelp: 'Usa las flechas arriba y abajo para moverlo en la lista.',
    lifeMoved: '{name} movido a la posición {position} de {count}.',
    lifeAreas: 'Ámbitos',
    lifeAreasEmpty: 'Aún no hay ámbitos. Añade uno, como Salud, Trabajo o Amigos, y después las puntuaciones y cifras que quieras seguir en él.',
    lifeAllAreas: 'Todos los ámbitos',
    lifeAreaLimit: 'Tienes {limit} ámbitos, el máximo posible.',
    lifeAreaMissing: 'Este ámbito no existe o se eliminó.',
    lifeAreaAddTitle: 'Añadir un ámbito',
    lifeAreaEditTitle: 'Editar {name}',
    lifeAreaName: 'Nombre',
    lifeAreaNamePlaceholder: 'Salud',
    lifeAreaNameRequired: 'Ponle un nombre al ámbito.',
    lifeAreaIcon: 'Emoji',
    lifeAreaUseColor: 'Color de acento',
    lifeAreaColor: 'Color',
    lifeAreaDescription: 'Descripción',
    lifeAreaDescriptionPlaceholder: 'Lo que abarca este ámbito',
    lifeAreaSensitive: 'Ámbito sensible',
    lifeAreaSensitiveHelp: 'Queda fuera de los paneles y del resumen del año; sus valores siguen difuminándose con el modo privado.',
    lifeAreaSensitiveBadge: 'Sensible',
    lifeAreaSensitiveNote: 'Ámbito sensible: queda fuera de los paneles y del resumen del año.',
    lifeAreaAdd: 'Añadir ámbito',
    lifeAreaAdded: '{name} añadido.',
    lifeAreaSaved: '{name} guardado.',
    lifeAreaArchived: '{name} archivado.',
    lifeAreaRestored: '{name} restaurado.',
    lifeAreaDeleted: '{name} eliminado.',
    lifeAreaDeleteTitle: '¿Eliminar {name}?',
    lifeAreaDeleteMessage: 'Sus subámbitos, sus indicadores y todos los valores registrados se eliminan para siempre. Archívalo para conservarlos.',
    lifeAreaArchivedNote: 'Este ámbito está archivado. Sus indicadores y valores se conservan; restáuralo desde la lista de ámbitos para volver a verlo con los demás.',
    lifeArchivedAreas: 'Ámbitos archivados',
    lifeArchivedAreasHelp: 'Conservados con sus indicadores y valores, fuera de la vista.',
    lifeMetricCount_one: '{count} indicador',
    lifeMetricCount_other: '{count} indicadores',
    lifeSubAreas: 'Subámbitos',
    lifeSubAreasHelp: 'Agrupa los indicadores del ámbito, como Citas, Amigos y Familia en Vida social.',
    lifeSubAreaName: 'Nombre del subámbito',
    lifeSubAreaNameRequired: 'Ponle un nombre al subámbito.',
    lifeSubAreaAdd: 'Añadir subámbito',
    lifeSubAreaAdded: '{name} añadido.',
    lifeSubAreaSaved: '{name} guardado.',
    lifeSubAreaDeleted: '{name} eliminado.',
    lifeSubAreaDeleteTitle: '¿Eliminar {name}?',
    lifeSubAreaDeleteMessage: 'Sus indicadores y sus valores se quedan en el ámbito, sin subámbito.',
    lifeSubAreaLimit: 'Este ámbito tiene {limit} subámbitos, el máximo posible.',
  },
};
