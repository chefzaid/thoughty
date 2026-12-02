import type { Language } from './translations';

/** The profile and settings page: personal details, profile picture, appearance, reading voice and journal preferences. */
export type SettingsTranslationKey =
  | "fullName"
  | "fullNameDescription"
  | "enterYourFullName"
  | "email"
  | "emailDescription"
  | "enterYourEmail"
  | "bio"
  | "bioDescription"
  | "writeSomethingAboutYourself"
  | "birthday"
  | "birthdayDescription"
  | "gender"
  | "genderDescription"
  | "genderNotSpecified"
  | "genderMale"
  | "genderFemale"
  | "genderOther"
  | "changeProfilePicture"
  | "editProfilePicture"
  | "profilePictureAlt"
  | "profilePicturePreview"
  | "profilePictureZoom"
  | "clickToUpload"
  | "maxFileSize"
  | "changeImage"
  | "theme"
  | "themeDescription"
  | "fontType"
  | "fontTypeDescription"
  | "fontTypeSystem"
  | "fontTypeSerif"
  | "fontTypeModern"
  | "fontTypeMono"
  | "fontTypeLegible"
  | "lineSpacing"
  | "lineSpacingDescription"
  | "lineSpacingNormal"
  | "lineSpacingRelaxed"
  | "lineSpacingLoose"
  | "letterSpacing"
  | "letterSpacingDescription"
  | "letterSpacingNormal"
  | "letterSpacingWide"
  | "letterSpacingWider"
  | "fontSize"
  | "fontSizeDescription"
  | "fontColor"
  | "fontColorDescription"
  | "highContrast"
  | "highContrastDescription"
  | "fontPreview"
  | "fontPreviewDescription"
  | "fontPreviewKicker"
  | "fontPreviewSample"
  | "ttsVoice"
  | "ttsVoiceDescription"
  | "ttsVoiceDefault"
  | "ttsVoiceSystemLabel"
  | "previewTtsVoice"
  | "previewingTtsVoice"
  | "ttsVoicePreviewSample"
  | "maxPinnedEntries"
  | "maxPinnedEntriesDescription"
  | "defaultVisibility"
  | "language"
  | "toggleTheme"
  | "saveSettings"
  | "settingsSaved"
  | "settingsSaveFailed"
  | "settingsUnreadSaveRefused"
  | "personalInfo"
  | "appearance"
  | "memberSince"
  | "readDates"
  | "readDatesDescription"
  | "markdownEnabled"
  | "markdownDisabled";

export const settingsTranslations: Record<Language, Record<SettingsTranslationKey, string>> = {
  en: {
    fullName: "Full Name",
    fullNameDescription: "Your full name as you want it displayed",
    enterYourFullName: "Enter your full name",
    email: "Email",
    emailDescription: "Your email address for account notifications",
    enterYourEmail: "Enter your email",
    bio: "Bio",
    bioDescription: "A short description about yourself",
    writeSomethingAboutYourself: "Write something about yourself...",
    birthday: "Birthday",
    birthdayDescription: "Your date of birth",
    gender: "Gender",
    genderDescription: "Optional",
    genderNotSpecified: "Prefer not to say",
    genderMale: "Male",
    genderFemale: "Female",
    genderOther: "Other",
    changeProfilePicture: "Change profile picture",
    editProfilePicture: "Edit Profile Picture",
    profilePictureAlt: "Profile picture",
    profilePicturePreview: "Profile picture preview",
    profilePictureZoom: "Zoom",
    clickToUpload: "Click to upload an image",
    maxFileSize: "Maximum file size: 5MB",
    changeImage: "Choose different image",
    theme: "Theme",
    themeDescription: "Choose your preferred color scheme",
    fontType: "Font style",
    fontTypeDescription: "Pick the typeface that feels easiest to read",
    fontTypeSystem: "System UI",
    fontTypeSerif: "Classic serif",
    fontTypeModern: "Modern sans",
    fontTypeMono: "Monospace",
    fontTypeLegible: "Easy to read (Atkinson Hyperlegible)",
    lineSpacing: "Line spacing",
    lineSpacingDescription: "Room between the lines of your entries",
    lineSpacingNormal: "Normal",
    lineSpacingRelaxed: "Relaxed",
    lineSpacingLoose: "Loose",
    letterSpacing: "Letter spacing",
    letterSpacingDescription: "Room between the letters of your entries",
    letterSpacingNormal: "Normal",
    letterSpacingWide: "Wide",
    letterSpacingWider: "Wider",
    fontSize: "Font size",
    fontSizeDescription: "Adjust the base text size used across the app",
    fontColor: "Font color",
    fontColorDescription: "Set a preferred text color for your interface",
    highContrast: "High contrast",
    highContrastDescription:
      "Increase outlines and contrast across the app for easier reading.",
    fontPreview: "Preview",
    fontPreviewDescription:
      "Check how your chosen type, size, color, and spacing look together before saving.",
    fontPreviewKicker: "Sample entry",
    fontPreviewSample:
      "Quiet details become easier to notice when the page matches how you like to read and write.",
    ttsVoice: "Voice for read aloud",
    ttsVoiceDescription:
      "Choose which voice Thoughty uses when reading entries aloud.",
    ttsVoiceDefault: "System default voice",
    ttsVoiceSystemLabel: "system default",
    previewTtsVoice: "Preview voice",
    previewingTtsVoice: "Previewing...",
    ttsVoicePreviewSample:
      "This is how your journal will sound when Thoughty reads it aloud.",
    maxPinnedEntries: "Pinned entries limit",
    maxPinnedEntriesDescription:
      "Maximum entries that can stay pinned at the top of the journal",
    defaultVisibility: "Default Visibility",
    language: "Language",
    toggleTheme: "Toggle theme",
    saveSettings: "Save Changes",
    settingsSaved: "Settings saved successfully",
    settingsSaveFailed: "Your settings could not be saved, so the previous ones are back. Try again.",
    settingsUnreadSaveRefused: "Your settings could not be read yet, so this change was not saved. Reload the page and try again.",
    personalInfo: "Personal Information",
    appearance: "Appearance",
    memberSince: "Member since {year}",
    readDates: "Read dates aloud",
    readDatesDescription: "Include dates when reading entries aloud",
    markdownEnabled: "Markdown enabled - click to switch to plain text",
    markdownDisabled: "Plain text - click to enable Markdown formatting",
  },
  fr: {
    fullName: "Nom complet",
    fullNameDescription:
      "Votre nom complet tel que vous souhaitez qu'il soit affiché",
    enterYourFullName: "Entrez votre nom complet",
    email: "Email",
    emailDescription: "Votre adresse email pour les notifications du compte",
    enterYourEmail: "Entrez votre email",
    bio: "Biographie",
    bioDescription: "Une courte description de vous-même",
    writeSomethingAboutYourself: "Écrivez quelque chose sur vous...",
    birthday: "Date de naissance",
    birthdayDescription: "Votre date de naissance",
    gender: "Genre",
    genderDescription: "Optionnel",
    genderNotSpecified: "Préfère ne pas répondre",
    genderMale: "Homme",
    genderFemale: "Femme",
    genderOther: "Autre",
    changeProfilePicture: "Changer la photo de profil",
    editProfilePicture: "Modifier la photo de profil",
    profilePictureAlt: "Photo de profil",
    profilePicturePreview: "Aperçu de la photo de profil",
    profilePictureZoom: "Zoom",
    clickToUpload: "Cliquez pour télécharger une image",
    maxFileSize: "Taille maximale du fichier : 5 Mo",
    changeImage: "Choisir une autre image",
    theme: "Thème",
    themeDescription: "Choisissez votre palette de couleurs",
    fontType: "Style de police",
    fontTypeDescription: "Choisissez la police la plus confortable à lire",
    fontTypeSystem: "Interface système",
    fontTypeSerif: "Serif classique",
    fontTypeModern: "Sans moderne",
    fontTypeMono: "Monospace",
    fontTypeLegible: "Facile à lire (Atkinson Hyperlegible)",
    lineSpacing: "Interligne",
    lineSpacingDescription: "L’espace entre les lignes de vos notes",
    lineSpacingNormal: "Normal",
    lineSpacingRelaxed: "Aéré",
    lineSpacingLoose: "Très aéré",
    letterSpacing: "Espacement des lettres",
    letterSpacingDescription: "L’espace entre les lettres de vos notes",
    letterSpacingNormal: "Normal",
    letterSpacingWide: "Large",
    letterSpacingWider: "Très large",
    fontSize: "Taille du texte",
    fontSizeDescription:
      "Ajustez la taille de texte de base utilisée dans l’application",
    fontColor: "Couleur du texte",
    fontColorDescription:
      "Définissez une couleur de texte préférée pour votre interface",
    highContrast: "Contraste élevé",
    highContrastDescription:
      "Renforce les contours et le contraste dans l'application pour faciliter la lecture.",
    fontPreview: "Aperçu",
    fontPreviewDescription:
      "Vérifiez l’ensemble police, taille, couleur et espacement avant d’enregistrer.",
    fontPreviewKicker: "Exemple de note",
    fontPreviewSample:
      "Les détails calmes deviennent plus faciles à voir quand la page correspond à votre façon de lire et d’écrire.",
    ttsVoice: "Voix de lecture",
    ttsVoiceDescription:
      "Choisissez la voix que Thoughty utilise pour lire les entrées à voix haute.",
    ttsVoiceDefault: "Voix système par défaut",
    ttsVoiceSystemLabel: "par défaut",
    previewTtsVoice: "Écouter un aperçu",
    previewingTtsVoice: "Lecture...",
    ttsVoicePreviewSample:
      "Voici comment votre journal sonnera lorsque Thoughty le lira à voix haute.",
    maxPinnedEntries: "Limite des entrées épinglées",
    maxPinnedEntriesDescription:
      "Nombre maximum d'entrées qui peuvent rester épinglées en haut du journal",
    defaultVisibility: "Visibilité par défaut",
    language: "Langue",
    toggleTheme: "Changer de thème",
    saveSettings: "Enregistrer",
    settingsSaved: "Paramètres enregistrés avec succès",
    settingsSaveFailed: "Vos paramètres n'ont pas pu être enregistrés : les précédents sont rétablis. Réessayez.",
    settingsUnreadSaveRefused: "Vos paramètres n'ont pas encore pu être lus : ce changement n'a pas été enregistré. Rechargez la page et réessayez.",
    personalInfo: "Informations personnelles",
    appearance: "Apparence",
    memberSince: "Membre depuis {year}",
    readDates: "Lire les dates à voix haute",
    readDatesDescription: "Inclure les dates lors de la lecture des entrées",
    markdownEnabled: "Markdown activé - cliquez pour passer au texte brut",
    markdownDisabled: "Texte brut - cliquez pour activer le formatage Markdown",
  },
  es: {
    fullName: "Nombre completo",
    fullNameDescription: "Tu nombre completo tal como quieres que se muestre",
    enterYourFullName: "Escribe tu nombre completo",
    email: "Correo",
    emailDescription: "Tu dirección de correo para los avisos de la cuenta",
    enterYourEmail: "Escribe tu correo",
    bio: "Biografía",
    bioDescription: "Una breve descripción sobre ti",
    writeSomethingAboutYourself: "Escribe algo sobre ti...",
    birthday: "Cumpleaños",
    birthdayDescription: "Tu fecha de nacimiento",
    gender: "Género",
    genderDescription: "Opcional",
    genderNotSpecified: "Prefiero no decirlo",
    genderMale: "Masculino",
    genderFemale: "Femenino",
    genderOther: "Otro",
    changeProfilePicture: "Cambiar la foto de perfil",
    editProfilePicture: "Editar la foto de perfil",
    profilePictureAlt: "Foto de perfil",
    profilePicturePreview: "Vista previa de la foto de perfil",
    profilePictureZoom: "Zoom",
    clickToUpload: "Haz clic para subir una imagen",
    maxFileSize: "Tamaño máximo del archivo: 5 MB",
    changeImage: "Elegir otra imagen",
    theme: "Tema",
    themeDescription: "Elige tu esquema de colores preferido",
    fontType: "Estilo de letra",
    fontTypeDescription: "Elige la tipografía que te resulte más fácil de leer",
    fontTypeSystem: "Del sistema",
    fontTypeSerif: "Serifa clásica",
    fontTypeModern: "Sin serifa moderna",
    fontTypeMono: "Monoespaciada",
    fontTypeLegible: "Fácil de leer (Atkinson Hyperlegible)",
    lineSpacing: "Interlineado",
    lineSpacingDescription: "Espacio entre las líneas de tus entradas",
    lineSpacingNormal: "Normal",
    lineSpacingRelaxed: "Amplio",
    lineSpacingLoose: "Muy amplio",
    letterSpacing: "Espaciado entre letras",
    letterSpacingDescription: "Espacio entre las letras de tus entradas",
    letterSpacingNormal: "Normal",
    letterSpacingWide: "Amplio",
    letterSpacingWider: "Muy amplio",
    fontSize: "Tamaño de letra",
    fontSizeDescription: "Ajusta el tamaño base del texto en toda la aplicación",
    fontColor: "Color de letra",
    fontColorDescription: "Elige un color de texto preferido para tu interfaz",
    highContrast: "Alto contraste",
    highContrastDescription: "Aumenta los contornos y el contraste en toda la aplicación para leer con más facilidad.",
    fontPreview: "Vista previa",
    fontPreviewDescription:
      "Comprueba cómo quedan juntos la tipografía, el tamaño, el color y el espaciado que elegiste antes de guardar.",
    fontPreviewKicker: "Entrada de ejemplo",
    fontPreviewSample:
      "Los pequeños detalles se notan más cuando la página se adapta a tu forma de leer y de escribir.",
    ttsVoice: "Voz para leer en voz alta",
    ttsVoiceDescription: "Elige qué voz usa Thoughty al leer las entradas en voz alta.",
    ttsVoiceDefault: "Voz predeterminada del sistema",
    ttsVoiceSystemLabel: "predeterminada del sistema",
    previewTtsVoice: "Probar la voz",
    previewingTtsVoice: "Probando...",
    ttsVoicePreviewSample: "Así sonará tu diario cuando Thoughty lo lea en voz alta.",
    maxPinnedEntries: "Límite de entradas fijadas",
    maxPinnedEntriesDescription:
      "Número máximo de entradas que pueden quedarse fijadas en la parte superior del diario",
    defaultVisibility: "Visibilidad predeterminada",
    language: "Idioma",
    toggleTheme: "Cambiar el tema",
    saveSettings: "Guardar los cambios",
    settingsSaved: "Ajustes guardados",
    settingsSaveFailed:
      "No se pudieron guardar tus ajustes, así que se restauraron los anteriores. Vuelve a intentarlo.",
    settingsUnreadSaveRefused:
      "Todavía no se pudieron leer tus ajustes, así que este cambio no se guardó. Recarga la página y vuelve a intentarlo.",
    personalInfo: "Información personal",
    appearance: "Apariencia",
    memberSince: "Miembro desde {year}",
    readDates: "Leer las fechas en voz alta",
    readDatesDescription: "Incluir las fechas al leer las entradas en voz alta",
    markdownEnabled: "Markdown activado: haz clic para pasar a texto sin formato",
    markdownDisabled: "Texto sin formato: haz clic para activar el formato Markdown",
  },
};
