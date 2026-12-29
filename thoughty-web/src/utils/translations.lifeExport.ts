import type { Language } from './translations';

/** Life tracking's export: values as a CSV the import reads back, log items as a CSV, everything as JSON (ADR 0029). */
export type LifeExportTranslationKey =
  | 'lifeExportTitle'
  | 'lifeExportHint'
  | 'lifeExportScope'
  | 'lifeExportEverything'
  | 'lifeExport_values'
  | 'lifeExport_items'
  | 'lifeExport_xlsx'
  | 'lifeExport_json'
  | 'lifeExportSheetValues'
  | 'lifeExportSheetItems'
  | 'lifeExportPreparing'
  | 'lifeExportDone'
  | 'lifeExportFailed'
  | 'lifeExportArea'
  | 'lifeExportMetric'
  | 'lifeExportPeriod'
  | 'lifeExportValue'
  | 'lifeExportLog'
  | 'lifeExportItemTitle'
  | 'lifeExportStatus'
  | 'lifeExportDate'
  | 'lifeExportLastDay'
  | 'lifeExportFields';

export const lifeExportTranslations: Record<Language, Record<LifeExportTranslationKey, string>> = {
  en: {
    lifeExportTitle: 'Export',
    lifeExportHint: 'Download your values as a CSV the import reads back, your log items as a CSV, both sheets in an Excel workbook, or everything with your areas, metrics and logs as JSON. Calculated and counted values follow from the others and are left out.',
    lifeExportScope: 'What to export',
    lifeExportEverything: 'Everything',
    lifeExport_values: 'Values (CSV)',
    lifeExport_items: 'Log items (CSV)',
    lifeExport_xlsx: 'Spreadsheet (Excel)',
    lifeExport_json: 'Everything (JSON)',
    lifeExportSheetValues: 'Values',
    lifeExportSheetItems: 'Log items',
    lifeExportPreparing: 'Preparing the file…',
    lifeExportDone: 'The file is downloaded.',
    lifeExportFailed: 'The file could not be made: Life tracking could not be read. Try again.',
    lifeExportArea: 'Area',
    lifeExportMetric: 'Metric',
    lifeExportPeriod: 'Period',
    lifeExportValue: 'Value',
    lifeExportLog: 'Log',
    lifeExportItemTitle: 'Title',
    lifeExportStatus: 'Status',
    lifeExportDate: 'Date',
    lifeExportLastDay: 'Last day',
    lifeExportFields: 'Fields',
  },
  fr: {
    lifeExportTitle: 'Exporter',
    lifeExportHint: 'Téléchargez vos valeurs en CSV que l’import relit, les éléments de vos carnets en CSV, les deux feuilles dans un classeur Excel, ou tout, avec vos domaines, indicateurs et carnets, en JSON. Les valeurs calculées et comptées découlent des autres et sont laissées de côté.',
    lifeExportScope: 'Quoi exporter',
    lifeExportEverything: 'Tout',
    lifeExport_values: 'Valeurs (CSV)',
    lifeExport_items: 'Éléments des carnets (CSV)',
    lifeExport_xlsx: 'Classeur (Excel)',
    lifeExport_json: 'Tout (JSON)',
    lifeExportSheetValues: 'Valeurs',
    lifeExportSheetItems: 'Éléments des carnets',
    lifeExportPreparing: 'Préparation du fichier…',
    lifeExportDone: 'Le fichier est téléchargé.',
    lifeExportFailed: 'Le fichier n’a pas pu être créé : le suivi de vie n’a pas pu être lu. Réessayez.',
    lifeExportArea: 'Domaine',
    lifeExportMetric: 'Indicateur',
    lifeExportPeriod: 'Période',
    lifeExportValue: 'Valeur',
    lifeExportLog: 'Carnet',
    lifeExportItemTitle: 'Titre',
    lifeExportStatus: 'Statut',
    lifeExportDate: 'Date',
    lifeExportLastDay: 'Dernier jour',
    lifeExportFields: 'Champs',
  },
  es: {
    lifeExportTitle: 'Exportar',
    lifeExportHint: 'Descarga tus valores en CSV que la importación vuelve a leer, los elementos de tus registros en CSV, ambas hojas en un libro de Excel, o todo, con tus ámbitos, indicadores y registros, en JSON. Los valores calculados y contados se derivan de los demás y se dejan fuera.',
    lifeExportScope: 'Qué exportar',
    lifeExportEverything: 'Todo',
    lifeExport_values: 'Valores (CSV)',
    lifeExport_items: 'Elementos de registros (CSV)',
    lifeExport_xlsx: 'Libro (Excel)',
    lifeExport_json: 'Todo (JSON)',
    lifeExportSheetValues: 'Valores',
    lifeExportSheetItems: 'Elementos de registros',
    lifeExportPreparing: 'Preparando el archivo…',
    lifeExportDone: 'El archivo se ha descargado.',
    lifeExportFailed: 'No se pudo crear el archivo: no se pudo leer el seguimiento vital. Inténtalo de nuevo.',
    lifeExportArea: 'Ámbito',
    lifeExportMetric: 'Indicador',
    lifeExportPeriod: 'Periodo',
    lifeExportValue: 'Valor',
    lifeExportLog: 'Registro',
    lifeExportItemTitle: 'Título',
    lifeExportStatus: 'Estado',
    lifeExportDate: 'Fecha',
    lifeExportLastDay: 'Último día',
    lifeExportFields: 'Campos',
  },
};
