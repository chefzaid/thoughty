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
  es: {
    book: "Libro",
    bookDescription:
      "Convierte tus entradas en un libro, a partir de {diaryName}, de una búsqueda guardada o de las entradas que elijas: los capítulos siguen las etiquetas, los años, los meses o un único capítulo, y la IA teje los pensamientos en una prosa fluida sin añadir nada que no sea tuyo.",
    bookTitleLabel: "Título",
    bookTitlePlaceholder: "Por defecto, el nombre del diario",
    bookAuthorLabel: "Autor",
    bookAuthorPlaceholder: "Por defecto, tu nombre de usuario",
    bookFormatLabel: "Formato del libro",
    bookFormatPdf: "PDF (.pdf)",
    bookFormatEpub: "EPUB (.epub)",
    bookFormatHtml: "HTML (.html)",
    bookChapterOrder: "Orden de los capítulos",
    bookChapterMode: "Tipo de capítulos",
    bookChapterModeTags: "Por etiqueta",
    bookChapterModeYear: "Por año",
    bookChapterModeMonth: "Por mes",
    chapterOrderAlpha: "Alfabético",
    chapterOrderEntries: "Más entradas primero",
    chapterOrderChrono: "Por fecha de la primera entrada",
    bookTagScope: "Entradas con varias etiquetas",
    tagScopeAll: "Aparecen en el capítulo de cada etiqueta",
    tagScopeFirst: "Aparecen solo en el capítulo de su primera etiqueta",
    bookWeavingMode: "Modo de tejido con IA",
    bookWeavingStrict: "Fiel a las entradas",
    bookWeavingCreative: "Transiciones creativas",
    bookIncludeUntagged: "Añadir un capítulo para las entradas sin etiqueta",
    bookIncludeDates: "Mostrar las fechas de las entradas",
    bookIncludeLocation: "Mostrar los lugares de las entradas",
    bookIncludeToc: "Incluir un índice",
    bookNarrative: "Tejer los pensamientos en una prosa fluida con IA",
    bookChapterFraming: "Añadir introducciones y resúmenes de capítulo con IA",
    bookEmbedImages: "Incluir las imágenes adjuntas",
    bookPages: "Páginas del libro",
    bookPagesHint:
      "Páginas propias opcionales, en todos los formatos. La dedicatoria y el epígrafe van después de la portadilla; una dedicatoria admite hasta {dedicationMax} caracteres, un epígrafe hasta {epigraphMax}.",
    bookDedicationLabel: "Dedicatoria",
    bookDedicationPlaceholder: "Para Marie, que siempre escuchó.",
    bookEpigraphLabel: "Epígrafe",
    bookEpigraphPlaceholder: "Una cita, y quién la dijo",
    bookClosingPage:
      "Terminar con una página «Sobre este libro»: las fechas de las entradas, cuántas hay y el día en que se hizo el libro",
    bookCover: "Portada",
    bookCoverTheme: "Tema de color de la portada",
    bookCoverThemeClassic: "Clásico",
    bookCoverThemeOcean: "Océano",
    bookCoverThemeForest: "Bosque",
    bookCoverThemeRose: "Rosa",
    bookCoverChooseImage: "Elegir una imagen de portada",
    bookCoverReplaceImage: "Reemplazar la imagen de portada",
    bookCoverRemoveImage: "Quitar la imagen de portada",
    bookCoverPreview: "Vista previa de la imagen de portada",
    bookCoverImageInvalid: "Elige una imagen PNG o JPEG de 2 MB como máximo.",
    bookInterior: "Interior",
    bookInteriorTheme: "Tema del interior",
    bookInteriorHint:
      "La tipografía, los márgenes, los inicios de capítulo y las fotos de las páginas. Vista previa del libro los muestra página por página; un libro EPUB o HTML toma la tipografía y el tamaño de las fotos, y Markdown no conserva ningún diseño propio.",
    bookInteriorStandard: "Estándar",
    bookInteriorStandardDescription:
      "Tipografía sin serifa, márgenes habituales, capítulos que empiezan en la parte superior de la página",
    bookInteriorElegant: "Elegante",
    bookInteriorElegantDescription:
      "Tipografía con serifa, márgenes amplios, inicios de capítulo centrados bajo una línea corta, fotos más estrechas",
    bookInteriorLargePrint: "Letra grande",
    bookInteriorLargePrintDescription:
      "Letra más grande con más espacio entre líneas, texto alineado a la izquierda, fotos más grandes",
    previewBook: "Vista previa de los capítulos",
    downloadBook: "Descargar el libro",
    generatingBook: "Generando...",
    bookOutline: "Esquema del libro",
    bookChaptersCount: "capítulos",
    bookEntriesCount: "entradas",
    bookNoChapters: "No se pudo crear ningún capítulo. Añade etiquetas a tus entradas para crear capítulos.",
    bookPreviewError: "No se pudo mostrar la vista previa del libro",
    bookExportSuccess: "Libro descargado",
    bookExportError: "No se pudo generar el libro",
    bookCloudProvider: "Destino en la nube",
    bookCloudProviderPlaceholder: "Ningún proveedor conectado",
    bookCloudConnectHint: "Conecta un proveedor en la nube en tu perfil para subir libros.",
    uploadBook: "Subir el libro",
    uploadingBook: "Subiendo el libro...",
    bookCloudUploadSuccess: "Se subió {name}",
    bookCloudUploadError: "No se pudo subir el libro",
    createBookVersion: "Guardar la primera versión",
    updateBookVersion: "Crear una versión nueva",
    savingBookVersion: "Guardando la versión del libro...",
    bookVersionHistory: "Historial de versiones",
    bookVersionEmpty: "Guarda una versión para conservar este libro y seguir sus cambios futuros.",
    bookVersionNumber: "Versión {version}",
    bookVersionCounts: "{chapters} · {entries}",
    bookVersionChapters_one: "{count} capítulo",
    bookVersionChapters_other: "{count} capítulos",
    bookVersionEntries_one: "{count} entrada",
    bookVersionEntries_other: "{count} entradas",
    bookVersionChanges: "{entries} · {chapters}",
    bookVersionNewEntries_one: "{count} entrada nueva",
    bookVersionNewEntries_other: "{count} entradas nuevas",
    bookVersionNewChapters_one: "{count} capítulo nuevo",
    bookVersionNewChapters_other: "{count} capítulos nuevos",
    bookVersionNewChapterTitles: "{chapters}: {titles}",
    bookVersionSaved: "Versión {version} del libro guardada",
    bookVersionSaveError: "No se pudo guardar la versión del libro",
    downloadBookVersion: "Descargar la versión {version}",
    bookVersionDownloadError: "No se pudo descargar la versión del libro",
  },
};
