import type { Language } from './translations';

/**
 * Life tracking's logs (ADR 0029 › Logs, slice 6): an area's logs, their fields and items, the table, cards and
 * year × month views, and the statuses from a wish to done.
 */
export type LifeLogsTranslationKey =
  | 'lifeLogs'
  | 'lifeLogsHelp'
  | 'lifeLogsEmpty'
  | 'lifeLogLimit'
  | 'lifeLogAddTitle'
  | 'lifeLogAdd'
  | 'lifeLogEditTitle'
  | 'lifeLogName'
  | 'lifeLogNamePlaceholder'
  | 'lifeLogNameRequired'
  | 'lifeLogIcon'
  | 'lifeLogFieldsLater'
  | 'lifeLogAdded'
  | 'lifeLogSaved'
  | 'lifeLogArchived'
  | 'lifeLogRestored'
  | 'lifeLogDeleted'
  | 'lifeLogDeleteTitle'
  | 'lifeLogDeleteMessage'
  | 'lifeLogDeleteItemsMessage'
  | 'lifeLogArchivedNote'
  | 'lifeLogArchivedTag'
  | 'lifeLogSettings'
  | 'lifeLogFields'
  | 'lifeLogFieldsEmpty'
  | 'lifeLogFieldLimit'
  | 'lifeLogFieldAddTitle'
  | 'lifeLogFieldAdd'
  | 'lifeLogFieldEditTitle'
  | 'lifeLogFieldName'
  | 'lifeLogFieldNamePlaceholder'
  | 'lifeLogFieldNameRequired'
  | 'lifeLogFieldType'
  | 'lifeLogFieldTypeFixed'
  | 'lifeLogFieldCurrency'
  | 'lifeLogFieldText'
  | 'lifeLogFieldNumber'
  | 'lifeLogFieldDuration'
  | 'lifeLogFieldMoney'
  | 'lifeLogFieldRating'
  | 'lifeLogFieldBoolean'
  | 'lifeLogFieldChoice'
  | 'lifeLogFieldFrequency'
  | 'lifeLogFieldTrend'
  | 'lifeLogFieldDate'
  | 'lifeLogFieldLink'
  | 'lifeLogFieldAdded'
  | 'lifeLogFieldSaved'
  | 'lifeLogFieldDeleted'
  | 'lifeLogFieldDeleteTitle'
  | 'lifeLogFieldDeleteMessage'
  | 'lifeLogFieldProblem'
  | 'lifeLogLinkInvalid'
  | 'lifeLogDateInvalid'
  | 'lifeLogNoValue'
  | 'lifeLogItemCount_one'
  | 'lifeLogItemCount_other'
  | 'lifeLogItemAddTitle'
  | 'lifeLogItemAddButton'
  | 'lifeLogItemAdd'
  | 'lifeLogItemEditTitle'
  | 'lifeLogItemTitle'
  | 'lifeLogItemTitleRequired'
  | 'lifeLogItemStatus'
  | 'lifeLogItemOccurredOn'
  | 'lifeLogItemEndedOn'
  | 'lifeLogItemDays'
  | 'lifeLogItemDatesInvalid'
  | 'lifeLogItemActions'
  | 'lifeLogItemAdded'
  | 'lifeLogItemSaved'
  | 'lifeLogItemDeleted'
  | 'lifeLogItemDeleteTitle'
  | 'lifeLogItemDeleteMessage'
  | 'lifeLogItemsEmpty'
  | 'lifeLogItemsNoneShown'
  | 'lifeLogStatusWishlist'
  | 'lifeLogStatusPlanned'
  | 'lifeLogStatusInProgress'
  | 'lifeLogStatusDone'
  | 'lifeLogStatusAbandoned'
  | 'lifeLogViews'
  | 'lifeLogViewTable'
  | 'lifeLogViewCards'
  | 'lifeLogViewMatrix'
  | 'lifeLogShow'
  | 'lifeLogShowAll'
  | 'lifeLogShowLogged'
  | 'lifeLogGroupBy'
  | 'lifeLogGroupByNone'
  | 'lifeLogGroupNone'
  | 'lifeLogTableOf'
  | 'lifeLogTableOfGroup'
  | 'lifeLogMatrixMeasure'
  | 'lifeLogMatrixCount'
  | 'lifeLogMatrixSum'
  | 'lifeLogMatrixCountCaption'
  | 'lifeLogMatrixSumCaption'
  | 'lifeLogMatrixYear'
  | 'lifeLogMatrixTotal'
  | 'lifeLogMatrixAverage'
  | 'lifeLogMatrixEmpty'
  | 'lifeSetupLogBadge'
  | 'lifeSetupChosenLogs'
  | 'lifeSetupLogCount_one'
  | 'lifeSetupLogCount_other'
  | 'lifeSetupUndoneKeptLogs_one'
  | 'lifeSetupUndoneKeptLogs_other'
  | 'lifeLogMatrixHelp';

export const lifeLogsTranslations: Record<Language, Record<LifeLogsTranslationKey, string>> = {
  en: {
    lifeLogs: 'Logs',
    lifeLogsHelp: 'Keep events and things with fields of your own: trips, books, purchases. Each log shows its items as a table, as cards, or counted by month.',
    lifeLogsEmpty: 'No log yet. Add one to keep trips, books or anything you want to list.',
    lifeLogLimit: 'This area has the most logs it can have ({limit}).',
    lifeLogAddTitle: 'New log',
    lifeLogAdd: 'Add the log',
    lifeLogEditTitle: 'Rename {name}',
    lifeLogName: 'Name',
    lifeLogNamePlaceholder: 'Trips, Books, Purchases…',
    lifeLogNameRequired: 'Give the log a name.',
    lifeLogIcon: 'Emoji',
    lifeLogFieldsLater: 'Once it is added, give it the fields its items fill, such as a country or a cost.',
    lifeLogAdded: 'Log {name} added.',
    lifeLogSaved: 'Log {name} saved.',
    lifeLogArchived: 'Log {name} archived.',
    lifeLogRestored: 'Log {name} restored.',
    lifeLogDeleted: 'Log {name} deleted.',
    lifeLogDeleteTitle: 'Delete the log {name}?',
    lifeLogDeleteMessage: 'The log is deleted for good.',
    lifeLogDeleteItemsMessage: 'The log is deleted for good, with every item in it.',
    lifeLogArchivedNote: 'This log is archived: its items stay as they are. Restore it to add or change items.',
    lifeLogArchivedTag: 'archived',
    lifeLogSettings: 'Settings',
    lifeLogFields: 'Fields',
    lifeLogFieldsEmpty: 'No field yet: items have a title, a status and days.',
    lifeLogFieldLimit: 'This log has the most fields it can have ({limit}).',
    lifeLogFieldAddTitle: 'Add a field',
    lifeLogFieldAdd: 'Add the field',
    lifeLogFieldEditTitle: 'Change {name}',
    lifeLogFieldName: 'Field name',
    lifeLogFieldNamePlaceholder: 'Country, Author, Cost…',
    lifeLogFieldNameRequired: 'Give the field a name.',
    lifeLogFieldType: 'Type',
    lifeLogFieldTypeFixed: 'Items are already in this log, so a field’s type stays as it is when items fill it.',
    lifeLogFieldCurrency: 'Currency',
    lifeLogFieldText: 'Text',
    lifeLogFieldNumber: 'Number',
    lifeLogFieldDuration: 'Duration',
    lifeLogFieldMoney: 'Amount of money',
    lifeLogFieldRating: 'Rating',
    lifeLogFieldBoolean: 'Yes or no',
    lifeLogFieldChoice: 'Choice',
    lifeLogFieldFrequency: 'How often',
    lifeLogFieldTrend: 'Trend',
    lifeLogFieldDate: 'Date',
    lifeLogFieldLink: 'Link',
    lifeLogFieldAdded: 'Field {name} added.',
    lifeLogFieldSaved: 'Field {name} saved.',
    lifeLogFieldDeleted: 'Field {name} deleted.',
    lifeLogFieldDeleteTitle: 'Delete the field {name}?',
    lifeLogFieldDeleteMessage: 'Every item’s value for this field is deleted with it.',
    lifeLogFieldProblem: '{name}: {problem}',
    lifeLogLinkInvalid: 'A link starts with http:// or https://.',
    lifeLogDateInvalid: 'Pick a day.',
    lifeLogNoValue: 'Not set',
    lifeLogItemCount_one: '{count} item',
    lifeLogItemCount_other: '{count} items',
    lifeLogItemAddTitle: 'Add to {log}',
    lifeLogItemAddButton: 'Add an item',
    lifeLogItemAdd: 'Add the item',
    lifeLogItemEditTitle: 'Change {title}',
    lifeLogItemTitle: 'Title',
    lifeLogItemTitleRequired: 'Give the item a title.',
    lifeLogItemStatus: 'Status',
    lifeLogItemOccurredOn: 'Day it happened or began',
    lifeLogItemEndedOn: 'Last day, if it lasted',
    lifeLogItemDays: 'When',
    lifeLogItemDatesInvalid: 'The last day needs a first day, and comes after it.',
    lifeLogItemActions: 'Actions',
    lifeLogItemAdded: '{title} added.',
    lifeLogItemSaved: '{title} saved.',
    lifeLogItemDeleted: '{title} deleted.',
    lifeLogItemDeleteTitle: 'Delete {title}?',
    lifeLogItemDeleteMessage: 'The item is deleted for good, with its values.',
    lifeLogItemsEmpty: 'Nothing in this log yet.',
    lifeLogItemsNoneShown: 'No item has this status.',
    lifeLogStatusWishlist: 'Wishlist',
    lifeLogStatusPlanned: 'Planned',
    lifeLogStatusInProgress: 'In progress',
    lifeLogStatusDone: 'Done',
    lifeLogStatusAbandoned: 'Abandoned',
    lifeLogViews: 'How to show the items',
    lifeLogViewTable: 'Table',
    lifeLogViewCards: 'Cards',
    lifeLogViewMatrix: 'By month',
    lifeLogShow: 'Show',
    lifeLogShowAll: 'Everything',
    lifeLogShowLogged: 'Done and in progress',
    lifeLogGroupBy: 'Group by',
    lifeLogGroupByNone: 'No grouping',
    lifeLogGroupNone: 'Not set',
    lifeLogTableOf: '{log}, as a table',
    lifeLogTableOfGroup: '{log}: {group}, as a table',
    lifeLogMatrixMeasure: 'Count',
    lifeLogMatrixCount: 'Items',
    lifeLogMatrixSum: 'Total of {field}',
    lifeLogMatrixCountCaption: '{log} by month and year',
    lifeLogMatrixSumCaption: '{log}: {field} by month and year',
    lifeLogMatrixYear: 'Year',
    lifeLogMatrixTotal: 'Total',
    lifeLogMatrixAverage: 'Average a year',
    lifeLogMatrixEmpty: 'Nothing done or in progress with a day yet.',
    lifeSetupLogBadge: 'log',
    lifeSetupChosenLogs: 'And {logs}.',
    lifeSetupLogCount_one: '{count} log',
    lifeSetupLogCount_other: '{count} logs',
    lifeSetupUndoneKeptLogs_one: '{count} log stays: items were added to it.',
    lifeSetupUndoneKeptLogs_other: '{count} logs stay: items were added to them.',
    lifeLogMatrixHelp: 'Counts the items done or in progress, in the month they began. Wishes, plans and items given up are left out.',
  },
  fr: {
    lifeLogs: 'Carnets',
    lifeLogsHelp: 'Gardez des événements et des choses avec vos propres champs : voyages, livres, achats. Chaque carnet montre ses éléments en tableau, en fiches ou comptés par mois.',
    lifeLogsEmpty: 'Aucun carnet pour l’instant. Ajoutez-en un pour garder vos voyages, vos livres ou tout ce que vous voulez lister.',
    lifeLogLimit: 'Ce domaine a atteint le nombre maximal de carnets ({limit}).',
    lifeLogAddTitle: 'Nouveau carnet',
    lifeLogAdd: 'Ajouter le carnet',
    lifeLogEditTitle: 'Renommer {name}',
    lifeLogName: 'Nom',
    lifeLogNamePlaceholder: 'Voyages, Livres, Achats…',
    lifeLogNameRequired: 'Donnez un nom au carnet.',
    lifeLogIcon: 'Émoji',
    lifeLogFieldsLater: 'Une fois ajouté, donnez-lui les champs que remplissent ses éléments, comme un pays ou un coût.',
    lifeLogAdded: 'Carnet {name} ajouté.',
    lifeLogSaved: 'Carnet {name} enregistré.',
    lifeLogArchived: 'Carnet {name} archivé.',
    lifeLogRestored: 'Carnet {name} restauré.',
    lifeLogDeleted: 'Carnet {name} supprimé.',
    lifeLogDeleteTitle: 'Supprimer le carnet {name} ?',
    lifeLogDeleteMessage: 'Le carnet est supprimé définitivement.',
    lifeLogDeleteItemsMessage: 'Le carnet est supprimé définitivement, avec tous ses éléments.',
    lifeLogArchivedNote: 'Ce carnet est archivé : ses éléments restent tels quels. Restaurez-le pour en ajouter ou en modifier.',
    lifeLogArchivedTag: 'archivé',
    lifeLogSettings: 'Réglages',
    lifeLogFields: 'Champs',
    lifeLogFieldsEmpty: 'Aucun champ pour l’instant : les éléments ont un titre, un statut et des dates.',
    lifeLogFieldLimit: 'Ce carnet a atteint le nombre maximal de champs ({limit}).',
    lifeLogFieldAddTitle: 'Ajouter un champ',
    lifeLogFieldAdd: 'Ajouter le champ',
    lifeLogFieldEditTitle: 'Modifier {name}',
    lifeLogFieldName: 'Nom du champ',
    lifeLogFieldNamePlaceholder: 'Pays, Auteur, Coût…',
    lifeLogFieldNameRequired: 'Donnez un nom au champ.',
    lifeLogFieldType: 'Type',
    lifeLogFieldTypeFixed: 'Ce carnet contient déjà des éléments : le type d’un champ qu’ils remplissent ne change plus.',
    lifeLogFieldCurrency: 'Devise',
    lifeLogFieldText: 'Texte',
    lifeLogFieldNumber: 'Nombre',
    lifeLogFieldDuration: 'Durée',
    lifeLogFieldMoney: 'Montant',
    lifeLogFieldRating: 'Note',
    lifeLogFieldBoolean: 'Oui ou non',
    lifeLogFieldChoice: 'Choix',
    lifeLogFieldFrequency: 'Fréquence',
    lifeLogFieldTrend: 'Tendance',
    lifeLogFieldDate: 'Date',
    lifeLogFieldLink: 'Lien',
    lifeLogFieldAdded: 'Champ {name} ajouté.',
    lifeLogFieldSaved: 'Champ {name} enregistré.',
    lifeLogFieldDeleted: 'Champ {name} supprimé.',
    lifeLogFieldDeleteTitle: 'Supprimer le champ {name} ?',
    lifeLogFieldDeleteMessage: 'La valeur de ce champ est supprimée de chaque élément.',
    lifeLogFieldProblem: '{name} : {problem}',
    lifeLogLinkInvalid: 'Un lien commence par http:// ou https://.',
    lifeLogDateInvalid: 'Choisissez un jour.',
    lifeLogNoValue: 'Non renseigné',
    lifeLogItemCount_one: '{count} élément',
    lifeLogItemCount_other: '{count} éléments',
    lifeLogItemAddTitle: 'Ajouter à {log}',
    lifeLogItemAddButton: 'Ajouter un élément',
    lifeLogItemAdd: 'Ajouter l’élément',
    lifeLogItemEditTitle: 'Modifier {title}',
    lifeLogItemTitle: 'Titre',
    lifeLogItemTitleRequired: 'Donnez un titre à l’élément.',
    lifeLogItemStatus: 'Statut',
    lifeLogItemOccurredOn: 'Jour où il a eu lieu ou commencé',
    lifeLogItemEndedOn: 'Dernier jour, s’il a duré',
    lifeLogItemDays: 'Quand',
    lifeLogItemDatesInvalid: 'Le dernier jour demande un premier jour, et vient après lui.',
    lifeLogItemActions: 'Actions',
    lifeLogItemAdded: '{title} ajouté.',
    lifeLogItemSaved: '{title} enregistré.',
    lifeLogItemDeleted: '{title} supprimé.',
    lifeLogItemDeleteTitle: 'Supprimer {title} ?',
    lifeLogItemDeleteMessage: 'L’élément est supprimé définitivement, avec ses valeurs.',
    lifeLogItemsEmpty: 'Rien dans ce carnet pour l’instant.',
    lifeLogItemsNoneShown: 'Aucun élément n’a ce statut.',
    lifeLogStatusWishlist: 'Envie',
    lifeLogStatusPlanned: 'Prévu',
    lifeLogStatusInProgress: 'En cours',
    lifeLogStatusDone: 'Fait',
    lifeLogStatusAbandoned: 'Abandonné',
    lifeLogViews: 'Affichage des éléments',
    lifeLogViewTable: 'Tableau',
    lifeLogViewCards: 'Fiches',
    lifeLogViewMatrix: 'Par mois',
    lifeLogShow: 'Afficher',
    lifeLogShowAll: 'Tout',
    lifeLogShowLogged: 'Fait et en cours',
    lifeLogGroupBy: 'Regrouper par',
    lifeLogGroupByNone: 'Sans regroupement',
    lifeLogGroupNone: 'Non renseigné',
    lifeLogTableOf: '{log}, en tableau',
    lifeLogTableOfGroup: '{log} : {group}, en tableau',
    lifeLogMatrixMeasure: 'Compter',
    lifeLogMatrixCount: 'Éléments',
    lifeLogMatrixSum: 'Total de {field}',
    lifeLogMatrixCountCaption: '{log} par mois et par année',
    lifeLogMatrixSumCaption: '{log} : {field} par mois et par année',
    lifeLogMatrixYear: 'Année',
    lifeLogMatrixTotal: 'Total',
    lifeLogMatrixAverage: 'Moyenne par an',
    lifeLogMatrixEmpty: 'Rien de fait ou en cours avec une date pour l’instant.',
    lifeSetupLogBadge: 'carnet',
    lifeSetupChosenLogs: 'Et {logs}.',
    lifeSetupLogCount_one: '{count} carnet',
    lifeSetupLogCount_other: '{count} carnets',
    lifeSetupUndoneKeptLogs_one: '{count} carnet reste : des éléments y ont été ajoutés.',
    lifeSetupUndoneKeptLogs_other: '{count} carnets restent : des éléments y ont été ajoutés.',
    lifeLogMatrixHelp: 'Compte les éléments faits ou en cours, au mois où ils ont commencé. Les envies, les projets et les abandons n’y sont pas.',
  },
  es: {
    lifeLogs: 'Registros',
    lifeLogsHelp: 'Guarda acontecimientos y cosas con tus propios campos: viajes, libros, compras. Cada registro muestra sus elementos en tabla, en fichas o contados por mes.',
    lifeLogsEmpty: 'Aún no hay registros. Añade uno para guardar viajes, libros o lo que quieras listar.',
    lifeLogLimit: 'Este ámbito tiene el máximo de registros ({limit}).',
    lifeLogAddTitle: 'Nuevo registro',
    lifeLogAdd: 'Añadir el registro',
    lifeLogEditTitle: 'Renombrar {name}',
    lifeLogName: 'Nombre',
    lifeLogNamePlaceholder: 'Viajes, Libros, Compras…',
    lifeLogNameRequired: 'Ponle un nombre al registro.',
    lifeLogIcon: 'Emoji',
    lifeLogFieldsLater: 'Una vez añadido, dale los campos que rellenan sus elementos, como un país o un coste.',
    lifeLogAdded: 'Registro {name} añadido.',
    lifeLogSaved: 'Registro {name} guardado.',
    lifeLogArchived: 'Registro {name} archivado.',
    lifeLogRestored: 'Registro {name} restaurado.',
    lifeLogDeleted: 'Registro {name} eliminado.',
    lifeLogDeleteTitle: '¿Eliminar el registro {name}?',
    lifeLogDeleteMessage: 'El registro se elimina para siempre.',
    lifeLogDeleteItemsMessage: 'El registro se elimina para siempre, con todos sus elementos.',
    lifeLogArchivedNote: 'Este registro está archivado: sus elementos se quedan como están. Restáuralo para añadir o cambiar elementos.',
    lifeLogArchivedTag: 'archivado',
    lifeLogSettings: 'Ajustes',
    lifeLogFields: 'Campos',
    lifeLogFieldsEmpty: 'Aún no hay campos: los elementos tienen un título, un estado y fechas.',
    lifeLogFieldLimit: 'Este registro tiene el máximo de campos ({limit}).',
    lifeLogFieldAddTitle: 'Añadir un campo',
    lifeLogFieldAdd: 'Añadir el campo',
    lifeLogFieldEditTitle: 'Cambiar {name}',
    lifeLogFieldName: 'Nombre del campo',
    lifeLogFieldNamePlaceholder: 'País, Autor, Coste…',
    lifeLogFieldNameRequired: 'Ponle un nombre al campo.',
    lifeLogFieldType: 'Tipo',
    lifeLogFieldTypeFixed: 'Este registro ya tiene elementos: el tipo de un campo que rellenan no cambia.',
    lifeLogFieldCurrency: 'Moneda',
    lifeLogFieldText: 'Texto',
    lifeLogFieldNumber: 'Número',
    lifeLogFieldDuration: 'Duración',
    lifeLogFieldMoney: 'Importe',
    lifeLogFieldRating: 'Valoración',
    lifeLogFieldBoolean: 'Sí o no',
    lifeLogFieldChoice: 'Opción',
    lifeLogFieldFrequency: 'Frecuencia',
    lifeLogFieldTrend: 'Tendencia',
    lifeLogFieldDate: 'Fecha',
    lifeLogFieldLink: 'Enlace',
    lifeLogFieldAdded: 'Campo {name} añadido.',
    lifeLogFieldSaved: 'Campo {name} guardado.',
    lifeLogFieldDeleted: 'Campo {name} eliminado.',
    lifeLogFieldDeleteTitle: '¿Eliminar el campo {name}?',
    lifeLogFieldDeleteMessage: 'El valor de este campo se elimina de cada elemento.',
    lifeLogFieldProblem: '{name}: {problem}',
    lifeLogLinkInvalid: 'Un enlace empieza por http:// o https://.',
    lifeLogDateInvalid: 'Elige un día.',
    lifeLogNoValue: 'Sin indicar',
    lifeLogItemCount_one: '{count} elemento',
    lifeLogItemCount_other: '{count} elementos',
    lifeLogItemAddTitle: 'Añadir a {log}',
    lifeLogItemAddButton: 'Añadir un elemento',
    lifeLogItemAdd: 'Añadir el elemento',
    lifeLogItemEditTitle: 'Cambiar {title}',
    lifeLogItemTitle: 'Título',
    lifeLogItemTitleRequired: 'Ponle un título al elemento.',
    lifeLogItemStatus: 'Estado',
    lifeLogItemOccurredOn: 'Día en que ocurrió o empezó',
    lifeLogItemEndedOn: 'Último día, si duró',
    lifeLogItemDays: 'Cuándo',
    lifeLogItemDatesInvalid: 'El último día necesita un primer día, y va después.',
    lifeLogItemActions: 'Acciones',
    lifeLogItemAdded: '{title} añadido.',
    lifeLogItemSaved: '{title} guardado.',
    lifeLogItemDeleted: '{title} eliminado.',
    lifeLogItemDeleteTitle: '¿Eliminar {title}?',
    lifeLogItemDeleteMessage: 'El elemento se elimina para siempre, con sus valores.',
    lifeLogItemsEmpty: 'Aún no hay nada en este registro.',
    lifeLogItemsNoneShown: 'Ningún elemento tiene este estado.',
    lifeLogStatusWishlist: 'Deseo',
    lifeLogStatusPlanned: 'Previsto',
    lifeLogStatusInProgress: 'En curso',
    lifeLogStatusDone: 'Hecho',
    lifeLogStatusAbandoned: 'Abandonado',
    lifeLogViews: 'Cómo mostrar los elementos',
    lifeLogViewTable: 'Tabla',
    lifeLogViewCards: 'Fichas',
    lifeLogViewMatrix: 'Por mes',
    lifeLogShow: 'Mostrar',
    lifeLogShowAll: 'Todo',
    lifeLogShowLogged: 'Hecho y en curso',
    lifeLogGroupBy: 'Agrupar por',
    lifeLogGroupByNone: 'Sin agrupar',
    lifeLogGroupNone: 'Sin indicar',
    lifeLogTableOf: '{log}, en tabla',
    lifeLogTableOfGroup: '{log}: {group}, en tabla',
    lifeLogMatrixMeasure: 'Contar',
    lifeLogMatrixCount: 'Elementos',
    lifeLogMatrixSum: 'Total de {field}',
    lifeLogMatrixCountCaption: '{log} por mes y año',
    lifeLogMatrixSumCaption: '{log}: {field} por mes y año',
    lifeLogMatrixYear: 'Año',
    lifeLogMatrixTotal: 'Total',
    lifeLogMatrixAverage: 'Media por año',
    lifeLogMatrixEmpty: 'Aún no hay nada hecho o en curso con fecha.',
    lifeSetupLogBadge: 'registro',
    lifeSetupChosenLogs: 'Y {logs}.',
    lifeSetupLogCount_one: '{count} registro',
    lifeSetupLogCount_other: '{count} registros',
    lifeSetupUndoneKeptLogs_one: 'Se queda {count} registro: se le añadieron elementos.',
    lifeSetupUndoneKeptLogs_other: 'Se quedan {count} registros: se les añadieron elementos.',
    lifeLogMatrixHelp: 'Cuenta los elementos hechos o en curso, en el mes en que empezaron. Los deseos, los planes y los abandonados no cuentan.',
  },
};
