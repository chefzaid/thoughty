import type { Language } from './translations';

/** An entry's optional place: the composer and editor field, the badge on the entry, the Profile switch and the export option. */
export type EntryLocationTranslationKey =
  | "entryLocationSetting"
  | "entryLocationSettingDescription"
  | "entryLocationLabel"
  | "entryLocationPlaceholder"
  | "entryLocationUseCurrent"
  | "entryLocationLocating"
  | "entryLocationFound"
  | "entryLocationDenied"
  | "entryLocationUnavailable"
  | "entryLocationCoordinates"
  | "entryLocationRemoveCoordinates"
  | "entryLocationNorth"
  | "entryLocationSouth"
  | "entryLocationEast"
  | "entryLocationWest"
  | "includeLocationShort"
  | "includeLocationHint";

export const entryLocationTranslations: Record<Language, Record<EntryLocationTranslationKey, string>> = {
  en: {
    entryLocationSetting: "Places on entries",
    entryLocationSettingDescription: "Offer a Place field when you write, which you type or fill from your device's location when you ask. Places stay private: never in the public feed or an entry's share link, and in exports and books only when you include them",
    entryLocationLabel: "Place",
    entryLocationPlaceholder: "Where are you? (optional)",
    entryLocationUseCurrent: "Use my location",
    entryLocationLocating: "Finding your location…",
    entryLocationFound: "Your location was added",
    entryLocationDenied: "Location access was refused. You can still type the place.",
    entryLocationUnavailable: "Your location could not be found. You can still type the place.",
    entryLocationCoordinates: "Coordinates: {coordinates}",
    entryLocationRemoveCoordinates: "Remove coordinates",
    entryLocationNorth: "N",
    entryLocationSouth: "S",
    entryLocationEast: "E",
    entryLocationWest: "W",
    includeLocationShort: "Include places",
    includeLocationHint: "Only JSON files carry the places of your entries",
  },
  fr: {
    entryLocationSetting: "Lieux des entrées",
    entryLocationSettingDescription: "Proposer un champ Lieu quand vous écrivez, que vous saisissez ou remplissez avec la position de votre appareil quand vous le demandez. Les lieux restent privés : jamais dans le fil public ni dans le lien de partage d'une entrée, et dans les exports et les livres seulement si vous les incluez",
    entryLocationLabel: "Lieu",
    entryLocationPlaceholder: "Où êtes-vous ? (facultatif)",
    entryLocationUseCurrent: "Utiliser ma position",
    entryLocationLocating: "Recherche de votre position…",
    entryLocationFound: "Votre position a été ajoutée",
    entryLocationDenied: "L'accès à la position a été refusé. Vous pouvez toujours saisir le lieu.",
    entryLocationUnavailable: "Votre position est introuvable. Vous pouvez toujours saisir le lieu.",
    entryLocationCoordinates: "Coordonnées : {coordinates}",
    entryLocationRemoveCoordinates: "Retirer les coordonnées",
    entryLocationNorth: "N",
    entryLocationSouth: "S",
    entryLocationEast: "E",
    entryLocationWest: "O",
    includeLocationShort: "Inclure les lieux",
    includeLocationHint: "Seuls les fichiers JSON contiennent les lieux de vos entrées",
  },
  es: {
    entryLocationSetting: "Lugares en las entradas",
    entryLocationSettingDescription:
      "Ofrece un campo Lugar al escribir, que escribes tú o que se rellena con la ubicación de tu dispositivo cuando lo pides. Los lugares siguen siendo privados: nunca aparecen en el feed público ni en el enlace para compartir de una entrada, y en las exportaciones y los libros solo cuando los incluyes",
    entryLocationLabel: "Lugar",
    entryLocationPlaceholder: "¿Dónde estás? (opcional)",
    entryLocationUseCurrent: "Usar mi ubicación",
    entryLocationLocating: "Buscando tu ubicación…",
    entryLocationFound: "Se añadió tu ubicación",
    entryLocationDenied: "Se rechazó el acceso a la ubicación. Aún puedes escribir el lugar.",
    entryLocationUnavailable: "No se pudo encontrar tu ubicación. Aún puedes escribir el lugar.",
    entryLocationCoordinates: "Coordenadas: {coordinates}",
    entryLocationRemoveCoordinates: "Quitar las coordenadas",
    entryLocationNorth: "N",
    entryLocationSouth: "S",
    entryLocationEast: "E",
    entryLocationWest: "O",
    includeLocationShort: "Incluir los lugares",
    includeLocationHint: "Solo los archivos JSON llevan los lugares de tus entradas",
  },
};
