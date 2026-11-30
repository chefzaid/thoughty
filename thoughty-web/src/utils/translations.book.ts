import type { Language } from './translations';

/** The book converter: options, cover, preview, cloud upload and saved versions. */
export type BookTranslationKey =
  | "book"
  | "bookDescription"
  | "bookTitleLabel"
  | "bookTitlePlaceholder"
  | "bookAuthorLabel"
  | "bookAuthorPlaceholder"
  | "bookFormatLabel"
  | "bookFormatPdf"
  | "bookFormatEpub"
  | "bookFormatHtml"
  | "bookChapterOrder"
  | "bookChapterMode"
  | "bookChapterModeTags"
  | "bookChapterModeYear"
  | "bookChapterModeMonth"
  | "chapterOrderAlpha"
  | "chapterOrderEntries"
  | "chapterOrderChrono"
  | "bookTagScope"
  | "tagScopeAll"
  | "tagScopeFirst"
  | "bookWeavingMode"
  | "bookWeavingStrict"
  | "bookWeavingCreative"
  | "bookIncludeUntagged"
  | "bookIncludeDates"
  | "bookIncludeLocation"
  | "bookIncludeToc"
  | "bookNarrative"
  | "bookChapterFraming"
  | "bookEmbedImages"
  | "bookPages"
  | "bookPagesHint"
  | "bookDedicationLabel"
  | "bookDedicationPlaceholder"
  | "bookEpigraphLabel"
  | "bookEpigraphPlaceholder"
  | "bookClosingPage"
  | "bookCover"
  | "bookCoverTheme"
  | "bookCoverThemeClassic"
  | "bookCoverThemeOcean"
  | "bookCoverThemeForest"
  | "bookCoverThemeRose"
  | "bookCoverChooseImage"
  | "bookCoverReplaceImage"
  | "bookCoverRemoveImage"
  | "bookCoverPreview"
  | "bookCoverImageInvalid"
  | "bookInterior"
  | "bookInteriorTheme"
  | "bookInteriorHint"
  | "bookInteriorStandard"
  | "bookInteriorStandardDescription"
  | "bookInteriorElegant"
  | "bookInteriorElegantDescription"
  | "bookInteriorLargePrint"
  | "bookInteriorLargePrintDescription"
  | "previewBook"
  | "downloadBook"
  | "generatingBook"
  | "bookOutline"
  | "bookChaptersCount"
  | "bookEntriesCount"
  | "bookNoChapters"
  | "bookPreviewError"
  | "bookExportSuccess"
  | "bookExportError"
  | "bookCloudProvider"
  | "bookCloudProviderPlaceholder"
  | "bookCloudConnectHint"
  | "uploadBook"
  | "uploadingBook"
  | "bookCloudUploadSuccess"
  | "bookCloudUploadError"
  | "createBookVersion"
  | "updateBookVersion"
  | "savingBookVersion"
  | "bookVersionHistory"
  | "bookVersionEmpty"
  | "bookVersionNumber"
  | "bookVersionCounts"
  | "bookVersionChapters_one"
  | "bookVersionChapters_other"
  | "bookVersionEntries_one"
  | "bookVersionEntries_other"
  | "bookVersionChanges"
  | "bookVersionNewEntries_one"
  | "bookVersionNewEntries_other"
  | "bookVersionNewChapters_one"
  | "bookVersionNewChapters_other"
  | "bookVersionNewChapterTitles"
  | "bookVersionSaved"
  | "bookVersionSaveError"
  | "downloadBookVersion"
  | "bookVersionDownloadError";

export const bookTranslations: Record<Language, Record<BookTranslationKey, string>> = {
  en: {
    book: "Book",
    bookDescription:
      "Turn your entries into a book, from {diaryName}, a saved search or entries you pick: chapters follow tags, years, months or one single chapter, and AI weaves the thoughts into flowing prose without adding anything that is not yours.",
    bookTitleLabel: "Title",
    bookTitlePlaceholder: "Defaults to the diary name",
    bookAuthorLabel: "Author",
    bookAuthorPlaceholder: "Defaults to your username",
    bookFormatLabel: "Book format",
    bookFormatPdf: "PDF (.pdf)",
    bookFormatEpub: "EPUB (.epub)",
    bookFormatHtml: "HTML (.html)",
    bookChapterOrder: "Chapter order",
    bookChapterMode: "Chapter type",
    bookChapterModeTags: "By tag",
    bookChapterModeYear: "By year",
    bookChapterModeMonth: "By month",
    chapterOrderAlpha: "Alphabetical",
    chapterOrderEntries: "Most entries first",
    chapterOrderChrono: "By first entry date",
    bookTagScope: "Entries with several tags",
    tagScopeAll: "Appear in every tag chapter",
    tagScopeFirst: "Appear in their first tag chapter only",
    bookWeavingMode: "AI weaving mode",
    bookWeavingStrict: "Strict to entries",
    bookWeavingCreative: "Creative transitions",
    bookIncludeUntagged: "Add a chapter for untagged entries",
    bookIncludeDates: "Show entry dates",
    bookIncludeLocation: "Show entry places",
    bookIncludeToc: "Include table of contents",
    bookNarrative: "Weave thoughts into flowing prose with AI",
    bookChapterFraming: "Add AI chapter introductions and summaries",
    bookEmbedImages: "Include image attachments",
    bookPages: "Book pages",
    bookPagesHint: "Optional pages of your own, in every format. The dedication and the epigraph follow the title page; a dedication takes up to {dedicationMax} characters, an epigraph up to {epigraphMax}.",
    bookDedicationLabel: "Dedication",
    bookDedicationPlaceholder: "For Marie, who listened.",
    bookEpigraphLabel: "Epigraph",
    bookEpigraphPlaceholder: "A quotation, and who said it",
    bookClosingPage: "End with an “About this book” page: the dates of the entries, how many there are, and the day the book was made",
    bookCover: "Cover",
    bookCoverTheme: "Cover color theme",
    bookCoverThemeClassic: "Classic",
    bookCoverThemeOcean: "Ocean",
    bookCoverThemeForest: "Forest",
    bookCoverThemeRose: "Rose",
    bookCoverChooseImage: "Choose cover image",
    bookCoverReplaceImage: "Replace cover image",
    bookCoverRemoveImage: "Remove cover image",
    bookCoverPreview: "Cover image preview",
    bookCoverImageInvalid: "Choose a PNG or JPEG image no larger than 2 MB.",
    bookInterior: "Interior",
    bookInteriorTheme: "Interior theme",
    bookInteriorHint: "The type, margins, chapter openings and photos of the pages. Preview Book shows them page by page; an EPUB or HTML book takes the type and photo size, and Markdown keeps no layout of its own.",
    bookInteriorStandard: "Standard",
    bookInteriorStandardDescription: "Sans-serif type, the usual margins, chapters opening at the top of the page",
    bookInteriorElegant: "Elegant",
    bookInteriorElegantDescription: "Serif type, wide margins, centered chapter openings under a short rule, narrower photos",
    bookInteriorLargePrint: "Large print",
    bookInteriorLargePrintDescription: "Larger type with more space between lines, text aligned left, larger photos",
    previewBook: "Preview Chapters",
    downloadBook: "Download Book",
    generatingBook: "Generating...",
    bookOutline: "Book Outline",
    bookChaptersCount: "chapters",
    bookEntriesCount: "entries",
    bookNoChapters:
      "No chapters could be built. Add tags to your entries to create chapters.",
    bookPreviewError: "Failed to preview book",
    bookExportSuccess: "Book downloaded successfully",
    bookExportError: "Failed to generate book",
    bookCloudProvider: "Cloud destination",
    bookCloudProviderPlaceholder: "No connected provider",
    bookCloudConnectHint:
      "Connect a cloud provider in your profile to upload books.",
    uploadBook: "Upload Book",
    uploadingBook: "Uploading book...",
    bookCloudUploadSuccess: "Uploaded {name} successfully",
    bookCloudUploadError: "Failed to upload book",
    createBookVersion: "Save First Version",
    updateBookVersion: "Create New Version",
    savingBookVersion: "Saving book version...",
    bookVersionHistory: "Version History",
    bookVersionEmpty:
      "Save a version to preserve this book and track future updates.",
    bookVersionNumber: "Version {version}",
    bookVersionCounts: "{chapters} · {entries}",
    bookVersionChapters_one: "{count} chapter",
    bookVersionChapters_other: "{count} chapters",
    bookVersionEntries_one: "{count} entry",
    bookVersionEntries_other: "{count} entries",
    bookVersionChanges: "{entries} · {chapters}",
    bookVersionNewEntries_one: "{count} new entry",
    bookVersionNewEntries_other: "{count} new entries",
    bookVersionNewChapters_one: "{count} new chapter",
    bookVersionNewChapters_other: "{count} new chapters",
    bookVersionNewChapterTitles: "{chapters}: {titles}",
    bookVersionSaved: "Book version {version} saved",
    bookVersionSaveError: "Failed to save book version",
    downloadBookVersion: "Download version {version}",
    bookVersionDownloadError: "Failed to download book version",
  },
  fr: {
    book: "Livre",
    bookDescription:
      "Transformez vos entrées en livre, depuis {diaryName}, une recherche enregistrée ou des entrées choisies : les chapitres suivent les tags, les années, les mois ou un seul chapitre, et l'IA tisse les pensées en prose fluide sans rien ajouter qui ne vienne de vous.",
    bookTitleLabel: "Titre",
    bookTitlePlaceholder: "Par défaut : le nom du journal",
    bookAuthorLabel: "Auteur",
    bookAuthorPlaceholder: "Par défaut : votre nom d'utilisateur",
    bookFormatLabel: "Format du livre",
    bookFormatPdf: "PDF (.pdf)",
    bookFormatEpub: "EPUB (.epub)",
    bookFormatHtml: "HTML (.html)",
    bookChapterOrder: "Ordre des chapitres",
    bookChapterMode: "Type de chapitre",
    bookChapterModeTags: "Par tag",
    bookChapterModeYear: "Par année",
    bookChapterModeMonth: "Par mois",
    chapterOrderAlpha: "Alphabétique",
    chapterOrderEntries: "Par nombre d'entrées",
    chapterOrderChrono: "Par date de première entrée",
    bookTagScope: "Entrées avec plusieurs tags",
    tagScopeAll: "Apparaissent dans chaque chapitre de tag",
    tagScopeFirst: "Apparaissent uniquement dans leur premier chapitre",
    bookWeavingMode: "Mode de tissage IA",
    bookWeavingStrict: "Strictement fidèle aux entrées",
    bookWeavingCreative: "Transitions créatives",
    bookIncludeUntagged: "Ajouter un chapitre pour les entrées sans tag",
    bookIncludeDates: "Afficher les dates des entrées",
    bookIncludeLocation: "Afficher les lieux des entrées",
    bookIncludeToc: "Inclure la table des matières",
    bookNarrative: "Tisser les pensées en prose fluide avec l'IA",
    bookChapterFraming:
      "Ajouter des introductions et résumés de chapitre par IA",
    bookEmbedImages: "Inclure les images jointes",
    bookPages: "Pages du livre",
    bookPagesHint: "Des pages bien à vous, facultatives, dans tous les formats. La dédicace et l’épigraphe suivent la page de titre ; une dédicace compte jusqu’à {dedicationMax} caractères, une épigraphe jusqu’à {epigraphMax}.",
    bookDedicationLabel: "Dédicace",
    bookDedicationPlaceholder: "Pour Marie, qui savait écouter.",
    bookEpigraphLabel: "Épigraphe",
    bookEpigraphPlaceholder: "Une citation, et qui l’a dite",
    bookClosingPage: "Terminer par une page « À propos de ce livre » : les dates des entrées, leur nombre et le jour où le livre a été fait",
    bookCover: "Couverture",
    bookCoverTheme: "Thème coloré de la couverture",
    bookCoverThemeClassic: "Classique",
    bookCoverThemeOcean: "Océan",
    bookCoverThemeForest: "Forêt",
    bookCoverThemeRose: "Rose",
    bookCoverChooseImage: "Choisir une image de couverture",
    bookCoverReplaceImage: "Remplacer l'image de couverture",
    bookCoverRemoveImage: "Supprimer l'image de couverture",
    bookCoverPreview: "Aperçu de l'image de couverture",
    bookCoverImageInvalid: "Choisissez une image PNG ou JPEG de 2 Mo maximum.",
    bookInterior: "Intérieur",
    bookInteriorTheme: "Thème de l’intérieur",
    bookInteriorHint: "Les caractères, les marges, les ouvertures de chapitre et les photos des pages. L’aperçu du livre les montre page par page ; un livre EPUB ou HTML en reprend les caractères et la taille des photos, et le Markdown n’a pas de mise en page.",
    bookInteriorStandard: "Standard",
    bookInteriorStandardDescription: "Caractères sans empattement, marges habituelles, chapitres ouverts en haut de page",
    bookInteriorElegant: "Élégant",
    bookInteriorElegantDescription: "Caractères à empattement, marges larges, ouvertures de chapitre centrées sous un filet, photos plus étroites",
    bookInteriorLargePrint: "Gros caractères",
    bookInteriorLargePrintDescription: "Texte plus grand et plus aéré, aligné à gauche, photos plus grandes",
    previewBook: "Aperçu des chapitres",
    downloadBook: "Télécharger le livre",
    generatingBook: "Génération...",
    bookOutline: "Plan du livre",
    bookChaptersCount: "chapitres",
    bookEntriesCount: "entrées",
    bookNoChapters:
      "Aucun chapitre n'a pu être créé. Ajoutez des tags à vos entrées pour créer des chapitres.",
    bookPreviewError: "Échec de l'aperçu du livre",
    bookExportSuccess: "Livre téléchargé avec succès",
    bookExportError: "Échec de la génération du livre",
    bookCloudProvider: "Destination cloud",
    bookCloudProviderPlaceholder: "Aucun fournisseur connecté",
    bookCloudConnectHint:
      "Connectez un fournisseur cloud dans votre profil pour téléverser des livres.",
    uploadBook: "Téléverser le livre",
    uploadingBook: "Téléversement du livre...",
    bookCloudUploadSuccess: "{name} téléversé avec succès",
    bookCloudUploadError: "Échec du téléversement du livre",
    createBookVersion: "Enregistrer la première version",
    updateBookVersion: "Créer une nouvelle version",
    savingBookVersion: "Enregistrement de la version...",
    bookVersionHistory: "Historique des versions",
    bookVersionEmpty:
      "Enregistrez une version pour conserver ce livre et suivre ses futures mises à jour.",
    bookVersionNumber: "Version {version}",
    bookVersionCounts: "{chapters} · {entries}",
    bookVersionChapters_one: "{count} chapitre",
    bookVersionChapters_other: "{count} chapitres",
    bookVersionEntries_one: "{count} entrée",
    bookVersionEntries_other: "{count} entrées",
    bookVersionChanges: "{entries} · {chapters}",
    bookVersionNewEntries_one: "{count} nouvelle entrée",
    bookVersionNewEntries_other: "{count} nouvelles entrées",
    bookVersionNewChapters_one: "{count} nouveau chapitre",
    bookVersionNewChapters_other: "{count} nouveaux chapitres",
    bookVersionNewChapterTitles: "{chapters} : {titles}",
    bookVersionSaved: "Version {version} du livre enregistrée",
    bookVersionSaveError: "Échec de l'enregistrement de la version du livre",
    downloadBookVersion: "Télécharger la version {version}",
    bookVersionDownloadError: "Échec du téléchargement de la version du livre",
  },
};
