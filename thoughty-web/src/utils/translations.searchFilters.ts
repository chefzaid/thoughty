import type { Language } from './translations';

/** The journal search box (keyword and semantic), the filters and the year and month navigation. */
export type SearchFiltersTranslationKey =
  | "searchPlaceholder"
  | "filterTagsPlaceholder"
  | "filterDatePlaceholder"
  | "filterVisibility"
  | "allEntries"
  | "resetFilters"
  | "year"
  | "month"
  | "newerYears"
  | "olderYears"
  | "visibilityFilter"
  | "searchMode"
  | "keywordSearchMode"
  | "semanticSearchMode"
  | "semanticSearchPlaceholder"
  | "runSemanticSearch"
  | "searchingSemantic"
  | "semanticSearchError"
  | "semanticSearchCount"
  | "semanticSearchLimited"
  | "randomEntry"
  | "randomEntryAnother"
  | "randomEntryHint"
  | "randomEntryEmpty"
  | "randomEntryOpened"
  | "randomEntryFailed";

export const searchFiltersTranslations: Record<Language, Record<SearchFiltersTranslationKey, string>> = {
  en: {
    searchPlaceholder: "Search content...",
    filterTagsPlaceholder: "Filter by tags...",
    filterDatePlaceholder: "Filter by date",
    filterVisibility: "Filter by visibility",
    allEntries: "All",
    resetFilters: "Reset Filters",
    year: "Year",
    month: "Month",
    newerYears: "Newer years",
    olderYears: "Older years",
    visibilityFilter: "Visibility",
    searchMode: "Search mode",
    keywordSearchMode: "Keywords",
    semanticSearchMode: "Meaning",
    semanticSearchPlaceholder: "Search by meaning or idea...",
    runSemanticSearch: "Search by meaning",
    searchingSemantic: "Searching entries by meaning...",
    semanticSearchError: "Meaning search is unavailable right now. Try again.",
    semanticSearchCount:
      "Closest matches: {matches}. Entries analyzed: {analyzed}.",
    semanticSearchLimited: "Only the 100 newest entries were analyzed.",
    randomEntry: "Random entry",
    randomEntryAnother: "Another one",
    randomEntryHint: "Open an entry picked at random among the current filters",
    randomEntryEmpty: "No entry matches these filters, so there is nothing to pick from.",
    randomEntryOpened: "Showing a random entry from {date}.",
    randomEntryFailed: "No entry could be picked right now. Try again.",
  },
  fr: {
    searchPlaceholder: "Rechercher...",
    filterTagsPlaceholder: "Filtrer par tags...",
    filterDatePlaceholder: "Filtrer par date",
    filterVisibility: "Filtrer par visibilité",
    allEntries: "Tous",
    resetFilters: "Réinitialiser",
    year: "Année",
    month: "Mois",
    newerYears: "Années plus récentes",
    olderYears: "Années plus anciennes",
    visibilityFilter: "Visibilité",
    searchMode: "Mode de recherche",
    keywordSearchMode: "Mots-clés",
    semanticSearchMode: "Sens",
    semanticSearchPlaceholder: "Rechercher par sens ou par idée...",
    runSemanticSearch: "Rechercher par sens",
    searchingSemantic: "Recherche des entrées par sens...",
    semanticSearchError: "La recherche par sens est indisponible. Réessayez.",
    semanticSearchCount:
      "Résultats proches : {matches}. Entrées analysées : {analyzed}.",
    semanticSearchLimited:
      "Seules les 100 entrées les plus récentes ont été analysées.",
    randomEntry: "Entrée au hasard",
    randomEntryAnother: "Une autre",
    randomEntryHint: "Ouvrir une entrée tirée au hasard parmi les filtres actuels",
    randomEntryEmpty: "Aucune entrée ne correspond à ces filtres : il n’y a rien à tirer au sort.",
    randomEntryOpened: "Entrée au hasard du {date}.",
    randomEntryFailed: "Impossible de tirer une entrée pour le moment. Réessayez.",
  },
  es: {
    searchPlaceholder: "Buscar en el contenido...",
    filterTagsPlaceholder: "Filtrar por etiquetas...",
    filterDatePlaceholder: "Filtrar por fecha",
    filterVisibility: "Filtrar por visibilidad",
    allEntries: "Todas",
    resetFilters: "Restablecer los filtros",
    year: "Año",
    month: "Mes",
    newerYears: "Años más recientes",
    olderYears: "Años más antiguos",
    visibilityFilter: "Visibilidad",
    searchMode: "Modo de búsqueda",
    keywordSearchMode: "Palabras clave",
    semanticSearchMode: "Significado",
    semanticSearchPlaceholder: "Buscar por significado o por idea...",
    runSemanticSearch: "Buscar por significado",
    searchingSemantic: "Buscando entradas por significado...",
    semanticSearchError: "La búsqueda por significado no está disponible en este momento. Vuelve a intentarlo.",
    semanticSearchCount: "Coincidencias más cercanas: {matches}. Entradas analizadas: {analyzed}.",
    semanticSearchLimited: "Solo se analizaron las 100 entradas más recientes.",
    randomEntry: "Entrada al azar",
    randomEntryAnother: "Otra",
    randomEntryHint: "Abrir una entrada elegida al azar entre los filtros actuales",
    randomEntryEmpty: "Ninguna entrada coincide con estos filtros, así que no hay nada entre lo que elegir.",
    randomEntryOpened: "Mostrando una entrada al azar del {date}.",
    randomEntryFailed: "No se pudo elegir ninguna entrada en este momento. Vuelve a intentarlo.",
  },
};
