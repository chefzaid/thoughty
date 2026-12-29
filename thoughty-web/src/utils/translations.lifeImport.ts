import type { Language } from './translations';

/**
 * Life tracking slice 11, bringing history in: a block of cells copied, pasted and filled in the grids, and the
 * spreadsheet import (`/life/import`).
 */
export type LifeImportTranslationKey =
  | 'lifeGridKeysHelp'
  | 'lifeGridActions'
  | 'lifeGridFillDown'
  | 'lifeGridFillRight'
  | 'lifeGridUndoPaste'
  | 'lifeGridUndoFill'
  | 'lifeGridSaving'
  | 'lifeGridPasted_one'
  | 'lifeGridPasted_other'
  | 'lifeGridFilled_one'
  | 'lifeGridFilled_other'
  | 'lifeGridCleared_one'
  | 'lifeGridCleared_other'
  | 'lifeGridRefused_one'
  | 'lifeGridRefused_other'
  | 'lifeGridSkipped_one'
  | 'lifeGridSkipped_other'
  | 'lifeGridBeyond_one'
  | 'lifeGridBeyond_other'
  | 'lifeGridNothingToFill'
  | 'lifeGridUndone_one'
  | 'lifeGridUndone_other'
  | 'lifeGridCopied_one'
  | 'lifeGridCopied_other'
  | 'lifeGridSelected_one'
  | 'lifeGridSelected_other'
  | 'lifeGridMoreRefused'
  | 'lifeGridRefusal'
  | 'lifeImportOpen'
  | 'lifeImportTitle'
  | 'lifeImportSubtitle'
  | 'lifeImportFileTitle'
  | 'lifeImportFileHelp'
  | 'lifeImportFileLabel'
  | 'lifeImportFile_type'
  | 'lifeImportFile_tooLarge'
  | 'lifeImportFile_invalid'
  | 'lifeImportFile_empty'
  | 'lifeImportFileRead'
  | 'lifeImportLayoutTitle'
  | 'lifeImportSheet'
  | 'lifeImportLayout'
  | 'lifeImportLayout_grid'
  | 'lifeImportLayout_gridHelp'
  | 'lifeImportLayout_rows'
  | 'lifeImportLayout_rowsHelp'
  | 'lifeImportLayout_long'
  | 'lifeImportLayout_longHelp'
  | 'lifeImportDateColumn'
  | 'lifeImportNameColumn'
  | 'lifeImportValueColumn'
  | 'lifeImportPreview'
  | 'lifeImportMatchTitle'
  | 'lifeImportMatchHelp'
  | 'lifeImportSource'
  | 'lifeImportMetric'
  | 'lifeImportValues'
  | 'lifeImportLeaveOut'
  | 'lifeImportSourceGrid'
  | 'lifeImportSourceColumn'
  | 'lifeImportSourceLabel'
  | 'lifeImportNoGrids'
  | 'lifeImportNoSources'
  | 'lifeImportCheckTitle'
  | 'lifeImportReplace'
  | 'lifeImportReplaceHelp'
  | 'lifeImportAdded_one'
  | 'lifeImportAdded_other'
  | 'lifeImportReplaced_one'
  | 'lifeImportReplaced_other'
  | 'lifeImportKept_one'
  | 'lifeImportKept_other'
  | 'lifeImportSame_one'
  | 'lifeImportSame_other'
  | 'lifeImportWorked_one'
  | 'lifeImportWorked_other'
  | 'lifeImportUnmatched_one'
  | 'lifeImportUnmatched_other'
  | 'lifeImportRefusedCount_one'
  | 'lifeImportRefusedCount_other'
  | 'lifeImportNothing'
  | 'lifeImportTooMany'
  | 'lifeImportApply_one'
  | 'lifeImportApply_other'
  | 'lifeImportImporting'
  | 'lifeImportDone_one'
  | 'lifeImportDone_other'
  | 'lifeImportUndo'
  | 'lifeImportWhenUnread'
  | 'lifeImportWhenCoarse'
  | 'lifeImportTwice'
  | 'lifeImportOutside'
  | 'lifeImportTemplatesTitle'
  | 'lifeImportTemplatesHelp'
  | 'lifeImportTemplate_finances'
  | 'lifeImportTemplate_subscriptions'
  | 'lifeImportTemplate_health'
  | 'lifeImportTemplate_mood'
  | 'lifeImportTemplateDownloaded';

export const lifeImportTranslations: Record<Language, Record<LifeImportTranslationKey, string>> = {
  en: {
    lifeGridKeysHelp: 'To work on several cells, hold Shift with the arrow keys (or Shift+click) to select them. Ctrl+C copies them, and Ctrl+V pastes cells copied from a spreadsheet. Ctrl+D and Ctrl+R fill down and right, and Ctrl+Z takes back the last paste or fill (Cmd on a Mac).',
    lifeGridActions: 'Selected cells of {grid}',
    lifeGridFillDown: 'Fill down',
    lifeGridFillRight: 'Fill right',
    lifeGridUndoPaste: 'Undo the paste',
    lifeGridUndoFill: 'Undo the fill',
    lifeGridSaving: 'Saving…',
    lifeGridPasted_one: '{count} value pasted.',
    lifeGridPasted_other: '{count} values pasted.',
    lifeGridFilled_one: '{count} value filled in.',
    lifeGridFilled_other: '{count} values filled in.',
    lifeGridCleared_one: '{count} cell emptied.',
    lifeGridCleared_other: '{count} cells emptied.',
    lifeGridRefused_one: '{count} refused:',
    lifeGridRefused_other: '{count} refused:',
    lifeGridSkipped_one: '{count} cell skipped: worked out, counted or outside its dates, it is not typed in.',
    lifeGridSkipped_other: '{count} cells skipped: worked out, counted or outside their dates, they are not typed in.',
    lifeGridBeyond_one: '{count} value fell beyond the grid and was left out.',
    lifeGridBeyond_other: '{count} values fell beyond the grid and were left out.',
    lifeGridNothingToFill: 'Nothing to fill from: select the cells to copy and the ones below or to the right of them.',
    lifeGridUndone_one: '{count} value put back as it was.',
    lifeGridUndone_other: '{count} values put back as they were.',
    lifeGridCopied_one: '{count} cell copied.',
    lifeGridCopied_other: '{count} cells copied.',
    lifeGridSelected_one: '{count} cell selected: {first}.',
    lifeGridSelected_other: '{count} cells selected, from {first} to {last}.',
    lifeGridMoreRefused: 'And {count} more.',
    lifeGridRefusal: '{cell}: {problem}',
    lifeImportOpen: 'Import from a spreadsheet',
    lifeImportTitle: 'Import from a spreadsheet',
    lifeImportSubtitle: 'Bring years of history in from a CSV or Excel file.',
    lifeImportFileTitle: 'Your spreadsheet',
    lifeImportFileHelp: 'A CSV, tab-separated or Excel (.xlsx) file of up to {mb} MB. It is read in this browser: only the values you import are sent.',
    lifeImportFileLabel: 'Spreadsheet file',
    lifeImportFile_type: 'This file is not a CSV or Excel (.xlsx) file. Save it as one from your spreadsheet first.',
    lifeImportFile_tooLarge: 'This file is larger than {mb} MB or holds too many cells: split it into smaller files.',
    lifeImportFile_invalid: 'This file cannot be read: it may be damaged or protected by a password.',
    lifeImportFile_empty: 'This file holds no values.',
    lifeImportFileRead: '{name} is read.',
    lifeImportLayoutTitle: 'How it is laid out',
    lifeImportSheet: 'Sheet',
    lifeImportLayout: 'Layout',
    lifeImportLayout_grid: 'Year × month grids',
    lifeImportLayout_gridHelp: 'A row per year and a column per month, one grid per metric under its name.',
    lifeImportLayout_rows: 'A row per date',
    lifeImportLayout_rowsHelp: 'Dates in one column and a metric in each of the others.',
    lifeImportLayout_long: 'A value per row',
    lifeImportLayout_longHelp: 'A date, a metric’s name and its value on each row.',
    lifeImportDateColumn: 'Dates in column',
    lifeImportNameColumn: 'Metric names in column',
    lifeImportValueColumn: 'Values in column',
    lifeImportPreview: 'The first rows of {sheet}',
    lifeImportMatchTitle: 'Into your metrics',
    lifeImportMatchHelp: 'Choose the metric each grid, column or name goes into; a grid goes into a monthly metric. One named like a metric of yours is matched to it.',
    lifeImportSource: 'In the spreadsheet',
    lifeImportMetric: 'Metric',
    lifeImportValues: 'Values',
    lifeImportLeaveOut: 'Leave out',
    lifeImportSourceGrid: 'Grid at {where}',
    lifeImportSourceColumn: 'Column {where}',
    lifeImportSourceLabel: '{label} ({where})',
    lifeImportNoGrids: 'No grid found: a grid has the twelve months in a row, after a column of years.',
    lifeImportNoSources: 'Nothing to import in this layout: choose another one, or other columns.',
    lifeImportCheckTitle: 'Before importing',
    lifeImportReplace: 'Replace values already recorded',
    lifeImportReplaceHelp: 'Left off, a period that already holds a value keeps it.',
    lifeImportAdded_one: '{count} new value',
    lifeImportAdded_other: '{count} new values',
    lifeImportReplaced_one: '{count} replaces a value recorded',
    lifeImportReplaced_other: '{count} replace values recorded',
    lifeImportKept_one: '{count} period keeps the value it holds',
    lifeImportKept_other: '{count} periods keep the value they hold',
    lifeImportSame_one: '{count} already recorded',
    lifeImportSame_other: '{count} already recorded',
    lifeImportWorked_one: '{count} counted from entries or a log, left as it is',
    lifeImportWorked_other: '{count} counted from entries or a log, left as they are',
    lifeImportUnmatched_one: '{count} left out',
    lifeImportUnmatched_other: '{count} left out',
    lifeImportRefusedCount_one: '{count} refused:',
    lifeImportRefusedCount_other: '{count} refused:',
    lifeImportNothing: 'Nothing to import yet: choose a metric for a grid, a column or a name.',
    lifeImportTooMany: 'This import holds more than {count} values: split the file and import each part.',
    lifeImportApply_one: 'Import {count} value',
    lifeImportApply_other: 'Import {count} values',
    lifeImportImporting: 'Importing…',
    lifeImportDone_one: '{count} value imported.',
    lifeImportDone_other: '{count} values imported.',
    lifeImportUndo: 'Undo the import',
    lifeImportWhenUnread: 'its date cannot be read.',
    lifeImportWhenCoarse: 'its date does not say which period it is for (a month for a daily metric, say).',
    lifeImportTwice: 'given again further on: the last one is imported.',
    lifeImportOutside: 'outside the dates the metric is tracked within.',
    lifeImportTemplatesTitle: 'CSV templates',
    lifeImportTemplatesHelp: 'Download a starter CSV with sample rows, fill in your own history, and import it above.',
    lifeImportTemplate_finances: 'Finances (CSV)',
    lifeImportTemplate_subscriptions: 'Subscriptions (CSV)',
    lifeImportTemplate_health: 'Health logs (CSV)',
    lifeImportTemplate_mood: 'Mood tracking (CSV)',
    lifeImportTemplateDownloaded: '{name} downloaded.',
  },
  fr: {
    lifeGridKeysHelp: 'Pour travailler sur plusieurs cases, sélectionnez-les avec Maj et les flèches (ou Maj+clic). Ctrl+C les copie, et Ctrl+V colle des cases copiées d’un tableur. Ctrl+D et Ctrl+R recopient vers le bas et vers la droite, et Ctrl+Z reprend le dernier collage ou la dernière recopie (Cmd sur un Mac).',
    lifeGridActions: 'Cases sélectionnées de {grid}',
    lifeGridFillDown: 'Recopier vers le bas',
    lifeGridFillRight: 'Recopier à droite',
    lifeGridUndoPaste: 'Annuler le collage',
    lifeGridUndoFill: 'Annuler la recopie',
    lifeGridSaving: 'Enregistrement…',
    lifeGridPasted_one: '{count} valeur collée.',
    lifeGridPasted_other: '{count} valeurs collées.',
    lifeGridFilled_one: '{count} valeur recopiée.',
    lifeGridFilled_other: '{count} valeurs recopiées.',
    lifeGridCleared_one: '{count} case vidée.',
    lifeGridCleared_other: '{count} cases vidées.',
    lifeGridRefused_one: '{count} refusée :',
    lifeGridRefused_other: '{count} refusées :',
    lifeGridSkipped_one: '{count} case passée : calculée, comptée ou hors de ses dates, elle ne se tape pas.',
    lifeGridSkipped_other: '{count} cases passées : calculées, comptées ou hors de leurs dates, elles ne se tapent pas.',
    lifeGridBeyond_one: '{count} valeur tombait hors de la grille et a été laissée de côté.',
    lifeGridBeyond_other: '{count} valeurs tombaient hors de la grille et ont été laissées de côté.',
    lifeGridNothingToFill: 'Rien à recopier : sélectionnez les cases à copier et celles en dessous ou à leur droite.',
    lifeGridUndone_one: '{count} valeur remise comme avant.',
    lifeGridUndone_other: '{count} valeurs remises comme avant.',
    lifeGridCopied_one: '{count} case copiée.',
    lifeGridCopied_other: '{count} cases copiées.',
    lifeGridSelected_one: '{count} case sélectionnée : {first}.',
    lifeGridSelected_other: '{count} cases sélectionnées, de {first} à {last}.',
    lifeGridMoreRefused: 'Et {count} de plus.',
    lifeGridRefusal: '{cell} : {problem}',
    lifeImportOpen: 'Importer un tableur',
    lifeImportTitle: 'Importer un tableur',
    lifeImportSubtitle: 'Reprenez des années d’historique depuis un fichier CSV ou Excel.',
    lifeImportFileTitle: 'Votre tableur',
    lifeImportFileHelp: 'Un fichier CSV, séparé par des tabulations ou Excel (.xlsx) de {mb} Mo au plus. Il est lu dans ce navigateur : seules les valeurs importées sont envoyées.',
    lifeImportFileLabel: 'Fichier du tableur',
    lifeImportFile_type: 'Ce fichier n’est pas un fichier CSV ou Excel (.xlsx). Enregistrez-le d’abord sous l’un de ces formats depuis votre tableur.',
    lifeImportFile_tooLarge: 'Ce fichier dépasse {mb} Mo ou contient trop de cases : divisez-le en fichiers plus petits.',
    lifeImportFile_invalid: 'Ce fichier ne peut pas être lu : il est peut-être endommagé ou protégé par un mot de passe.',
    lifeImportFile_empty: 'Ce fichier ne contient aucune valeur.',
    lifeImportFileRead: '{name} est lu.',
    lifeImportLayoutTitle: 'Sa disposition',
    lifeImportSheet: 'Feuille',
    lifeImportLayout: 'Disposition',
    lifeImportLayout_grid: 'Grilles année × mois',
    lifeImportLayout_gridHelp: 'Une ligne par année et une colonne par mois, une grille par indicateur sous son nom.',
    lifeImportLayout_rows: 'Une ligne par date',
    lifeImportLayout_rowsHelp: 'Les dates dans une colonne et un indicateur dans chacune des autres.',
    lifeImportLayout_long: 'Une valeur par ligne',
    lifeImportLayout_longHelp: 'Une date, le nom d’un indicateur et sa valeur sur chaque ligne.',
    lifeImportDateColumn: 'Dates dans la colonne',
    lifeImportNameColumn: 'Noms des indicateurs dans la colonne',
    lifeImportValueColumn: 'Valeurs dans la colonne',
    lifeImportPreview: 'Les premières lignes de {sheet}',
    lifeImportMatchTitle: 'Dans vos indicateurs',
    lifeImportMatchHelp: 'Choisissez l’indicateur où va chaque grille, colonne ou nom ; une grille va dans un indicateur mensuel. Ce qui porte le nom d’un de vos indicateurs y est associé.',
    lifeImportSource: 'Dans le tableur',
    lifeImportMetric: 'Indicateur',
    lifeImportValues: 'Valeurs',
    lifeImportLeaveOut: 'Laisser de côté',
    lifeImportSourceGrid: 'Grille en {where}',
    lifeImportSourceColumn: 'Colonne {where}',
    lifeImportSourceLabel: '{label} ({where})',
    lifeImportNoGrids: 'Aucune grille trouvée : une grille a les douze mois sur une ligne, après une colonne d’années.',
    lifeImportNoSources: 'Rien à importer dans cette disposition : choisissez-en une autre, ou d’autres colonnes.',
    lifeImportCheckTitle: 'Avant d’importer',
    lifeImportReplace: 'Remplacer les valeurs déjà enregistrées',
    lifeImportReplaceHelp: 'Sinon, une période qui a déjà une valeur la garde.',
    lifeImportAdded_one: '{count} nouvelle valeur',
    lifeImportAdded_other: '{count} nouvelles valeurs',
    lifeImportReplaced_one: '{count} remplace une valeur enregistrée',
    lifeImportReplaced_other: '{count} remplacent des valeurs enregistrées',
    lifeImportKept_one: '{count} période garde sa valeur',
    lifeImportKept_other: '{count} périodes gardent leur valeur',
    lifeImportSame_one: '{count} déjà enregistrée',
    lifeImportSame_other: '{count} déjà enregistrées',
    lifeImportWorked_one: '{count} comptée d’après les entrées ou un carnet, laissée telle quelle',
    lifeImportWorked_other: '{count} comptées d’après les entrées ou un carnet, laissées telles quelles',
    lifeImportUnmatched_one: '{count} laissée de côté',
    lifeImportUnmatched_other: '{count} laissées de côté',
    lifeImportRefusedCount_one: '{count} refusée :',
    lifeImportRefusedCount_other: '{count} refusées :',
    lifeImportNothing: 'Rien à importer pour l’instant : choisissez un indicateur pour une grille, une colonne ou un nom.',
    lifeImportTooMany: 'Cet import contient plus de {count} valeurs : divisez le fichier et importez chaque partie.',
    lifeImportApply_one: 'Importer {count} valeur',
    lifeImportApply_other: 'Importer {count} valeurs',
    lifeImportImporting: 'Import en cours…',
    lifeImportDone_one: '{count} valeur importée.',
    lifeImportDone_other: '{count} valeurs importées.',
    lifeImportUndo: 'Annuler l’import',
    lifeImportWhenUnread: 'sa date ne peut pas être lue.',
    lifeImportWhenCoarse: 'sa date ne dit pas de quelle période il s’agit (un mois pour un indicateur quotidien, par exemple).',
    lifeImportTwice: 'donnée à nouveau plus loin : la dernière est importée.',
    lifeImportOutside: 'en dehors des dates où l’indicateur est suivi.',
    lifeImportTemplatesTitle: 'Modèles CSV',
    lifeImportTemplatesHelp: 'Téléchargez un fichier CSV modèle avec quelques lignes d’exemple, remplissez votre historique, puis importez-le ci-dessus.',
    lifeImportTemplate_finances: 'Finances (CSV)',
    lifeImportTemplate_subscriptions: 'Abonnements (CSV)',
    lifeImportTemplate_health: 'Suivi santé (CSV)',
    lifeImportTemplate_mood: 'Suivi d’humeur (CSV)',
    lifeImportTemplateDownloaded: '{name} téléchargé.',
  },
  es: {
    lifeGridKeysHelp: 'Para trabajar con varias celdas, selecciónalas con Mayús y las flechas (o Mayús+clic). Ctrl+C las copia y Ctrl+V pega celdas copiadas de una hoja de cálculo. Ctrl+D y Ctrl+R rellenan hacia abajo y hacia la derecha, y Ctrl+Z deshace el último pegado o relleno (Cmd en un Mac).',
    lifeGridActions: 'Celdas seleccionadas de {grid}',
    lifeGridFillDown: 'Rellenar hacia abajo',
    lifeGridFillRight: 'Rellenar a la derecha',
    lifeGridUndoPaste: 'Deshacer el pegado',
    lifeGridUndoFill: 'Deshacer el relleno',
    lifeGridSaving: 'Guardando…',
    lifeGridPasted_one: '{count} valor pegado.',
    lifeGridPasted_other: '{count} valores pegados.',
    lifeGridFilled_one: '{count} valor rellenado.',
    lifeGridFilled_other: '{count} valores rellenados.',
    lifeGridCleared_one: '{count} celda vaciada.',
    lifeGridCleared_other: '{count} celdas vaciadas.',
    lifeGridRefused_one: '{count} rechazado:',
    lifeGridRefused_other: '{count} rechazados:',
    lifeGridSkipped_one: '{count} celda omitida: calculada, contada o fuera de sus fechas, no se escribe.',
    lifeGridSkipped_other: '{count} celdas omitidas: calculadas, contadas o fuera de sus fechas, no se escriben.',
    lifeGridBeyond_one: '{count} valor caía fuera de la cuadrícula y se dejó fuera.',
    lifeGridBeyond_other: '{count} valores caían fuera de la cuadrícula y se dejaron fuera.',
    lifeGridNothingToFill: 'No hay nada que rellenar: selecciona las celdas que copiar y las de debajo o a su derecha.',
    lifeGridUndone_one: '{count} valor devuelto a como estaba.',
    lifeGridUndone_other: '{count} valores devueltos a como estaban.',
    lifeGridCopied_one: '{count} celda copiada.',
    lifeGridCopied_other: '{count} celdas copiadas.',
    lifeGridSelected_one: '{count} celda seleccionada: {first}.',
    lifeGridSelected_other: '{count} celdas seleccionadas, de {first} a {last}.',
    lifeGridMoreRefused: 'Y {count} más.',
    lifeGridRefusal: '{cell}: {problem}',
    lifeImportOpen: 'Importar una hoja de cálculo',
    lifeImportTitle: 'Importar una hoja de cálculo',
    lifeImportSubtitle: 'Trae años de historial desde un archivo CSV o Excel.',
    lifeImportFileTitle: 'Tu hoja de cálculo',
    lifeImportFileHelp: 'Un archivo CSV, separado por tabulaciones o Excel (.xlsx) de hasta {mb} MB. Se lee en este navegador: solo se envían los valores que importas.',
    lifeImportFileLabel: 'Archivo de la hoja de cálculo',
    lifeImportFile_type: 'Este archivo no es un archivo CSV ni Excel (.xlsx). Guárdalo antes en uno de esos formatos desde tu hoja de cálculo.',
    lifeImportFile_tooLarge: 'Este archivo supera los {mb} MB o tiene demasiadas celdas: divídelo en archivos más pequeños.',
    lifeImportFile_invalid: 'Este archivo no se puede leer: puede estar dañado o protegido con contraseña.',
    lifeImportFile_empty: 'Este archivo no tiene ningún valor.',
    lifeImportFileRead: '{name} está leído.',
    lifeImportLayoutTitle: 'Cómo está organizada',
    lifeImportSheet: 'Hoja',
    lifeImportLayout: 'Organización',
    lifeImportLayout_grid: 'Cuadrículas año × mes',
    lifeImportLayout_gridHelp: 'Una fila por año y una columna por mes, una cuadrícula por indicador bajo su nombre.',
    lifeImportLayout_rows: 'Una fila por fecha',
    lifeImportLayout_rowsHelp: 'Las fechas en una columna y un indicador en cada una de las demás.',
    lifeImportLayout_long: 'Un valor por fila',
    lifeImportLayout_longHelp: 'Una fecha, el nombre de un indicador y su valor en cada fila.',
    lifeImportDateColumn: 'Fechas en la columna',
    lifeImportNameColumn: 'Nombres de los indicadores en la columna',
    lifeImportValueColumn: 'Valores en la columna',
    lifeImportPreview: 'Las primeras filas de {sheet}',
    lifeImportMatchTitle: 'En tus indicadores',
    lifeImportMatchHelp: 'Elige el indicador al que va cada cuadrícula, columna o nombre; una cuadrícula va a un indicador mensual. Lo que se llama como uno de tus indicadores se asocia a él.',
    lifeImportSource: 'En la hoja de cálculo',
    lifeImportMetric: 'Indicador',
    lifeImportValues: 'Valores',
    lifeImportLeaveOut: 'Dejar fuera',
    lifeImportSourceGrid: 'Cuadrícula en {where}',
    lifeImportSourceColumn: 'Columna {where}',
    lifeImportSourceLabel: '{label} ({where})',
    lifeImportNoGrids: 'No se ha encontrado ninguna cuadrícula: una cuadrícula tiene los doce meses en una fila, tras una columna de años.',
    lifeImportNoSources: 'No hay nada que importar con esta organización: elige otra, u otras columnas.',
    lifeImportCheckTitle: 'Antes de importar',
    lifeImportReplace: 'Reemplazar los valores ya registrados',
    lifeImportReplaceHelp: 'Si no, un periodo que ya tiene un valor lo conserva.',
    lifeImportAdded_one: '{count} valor nuevo',
    lifeImportAdded_other: '{count} valores nuevos',
    lifeImportReplaced_one: '{count} reemplaza un valor registrado',
    lifeImportReplaced_other: '{count} reemplazan valores registrados',
    lifeImportKept_one: '{count} periodo conserva su valor',
    lifeImportKept_other: '{count} periodos conservan su valor',
    lifeImportSame_one: '{count} ya registrado',
    lifeImportSame_other: '{count} ya registrados',
    lifeImportWorked_one: '{count} contado a partir de las entradas o de un registro, se deja como está',
    lifeImportWorked_other: '{count} contados a partir de las entradas o de un registro, se dejan como están',
    lifeImportUnmatched_one: '{count} dejado fuera',
    lifeImportUnmatched_other: '{count} dejados fuera',
    lifeImportRefusedCount_one: '{count} rechazado:',
    lifeImportRefusedCount_other: '{count} rechazados:',
    lifeImportNothing: 'Aún no hay nada que importar: elige un indicador para una cuadrícula, una columna o un nombre.',
    lifeImportTooMany: 'Esta importación tiene más de {count} valores: divide el archivo e importa cada parte.',
    lifeImportApply_one: 'Importar {count} valor',
    lifeImportApply_other: 'Importar {count} valores',
    lifeImportImporting: 'Importando…',
    lifeImportDone_one: '{count} valor importado.',
    lifeImportDone_other: '{count} valores importados.',
    lifeImportUndo: 'Deshacer la importación',
    lifeImportWhenUnread: 'su fecha no se puede leer.',
    lifeImportWhenCoarse: 'su fecha no dice a qué periodo corresponde (un mes para un indicador diario, por ejemplo).',
    lifeImportTwice: 'aparece de nuevo más adelante: se importa el último.',
    lifeImportOutside: 'fuera de las fechas en que se sigue el indicador.',
    lifeImportTemplatesTitle: 'Plantillas CSV',
    lifeImportTemplatesHelp: 'Descarga un archivo CSV de ejemplo, rellena tu historial e impórtalo arriba.',
    lifeImportTemplate_finances: 'Finanzas (CSV)',
    lifeImportTemplate_subscriptions: 'Suscripciones (CSV)',
    lifeImportTemplate_health: 'Registro de salud (CSV)',
    lifeImportTemplate_mood: 'Seguimiento de ánimo (CSV)',
    lifeImportTemplateDownloaded: '{name} descargado.',
  },
};
