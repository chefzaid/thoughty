import type { Language } from './translations';

/** The feed's private Saved list, and **Write about this** on another writer's entry. */
export type SavedEntriesTranslationKey =
  | 'feedSaved'
  | 'feedEmptySaved'
  | 'saveEntry'
  | 'savedEntry'
  | 'saveEntryBy'
  | 'saveUpdateError'
  | 'writeAboutEntryBy'
  | 'writeAboutReplaceMessage';

export const savedEntriesTranslations: Record<Language, Record<SavedEntriesTranslationKey, string>> = {
  en: {
    feedSaved: 'Saved',
    feedEmptySaved: 'Nothing saved yet. Save an entry from the feed to find it here again. Only you see this list, and the author is not told.',
    saveEntry: 'Save',
    savedEntry: 'Saved',
    saveEntryBy: 'Save the entry by {username}',
    saveUpdateError: 'Your Saved list could not be updated. Please try again.',
    writeAboutEntryBy: 'Write about the entry by {username}',
    writeAboutReplaceMessage:
      "The new entry form already holds a draft. Writing about this entry replaces its text, title, tags, time and mood with a short quote of it and its author's name, in a private entry dated today.",
  },
  fr: {
    feedSaved: 'Enregistrées',
    feedEmptySaved: "Rien d'enregistré pour l'instant. Enregistrez une entrée du fil pour la retrouver ici. Vous seul voyez cette liste, et son auteur n'en est pas averti.",
    saveEntry: 'Enregistrer',
    savedEntry: 'Enregistrée',
    saveEntryBy: "Enregistrer l'entrée de {username}",
    saveUpdateError: "Votre liste d'entrées enregistrées n'a pas pu être mise à jour. Veuillez réessayer.",
    writeAboutEntryBy: "Écrire au sujet de l'entrée de {username}",
    writeAboutReplaceMessage:
      "Le formulaire de nouvelle entrée contient déjà un brouillon. Écrire au sujet de cette entrée remplace son texte, son titre, ses tags, son heure et son humeur par une courte citation de l'entrée et le nom de son auteur, dans une entrée privée à la date d'aujourd'hui.",
  },
  es: {
    feedSaved: 'Guardadas',
    feedEmptySaved:
      'Todavía no hay nada guardado. Guarda una entrada del feed para volver a encontrarla aquí. Solo tú ves esta lista, y a su autor no se le avisa.',
    saveEntry: 'Guardar',
    savedEntry: 'Guardada',
    saveEntryBy: 'Guardar la entrada de {username}',
    saveUpdateError: 'No se pudo actualizar tu lista de Guardadas. Vuelve a intentarlo.',
    writeAboutEntryBy: 'Escribir sobre la entrada de {username}',
    writeAboutReplaceMessage:
      'El formulario de nueva entrada ya contiene un borrador. Escribir sobre esta entrada reemplaza su texto, su título, sus etiquetas, su hora y su estado de ánimo por una cita breve de ella y el nombre de su autor, en una entrada privada con fecha de hoy.',
  },
};
