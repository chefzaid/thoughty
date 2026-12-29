import type { Language } from './translations';

/**
 * Life tracking slice 8 (ADR 0029 › Counters, item links and reflections): counters of tags and people, notes written
 * from a grid cell, entries about log items, back-filling and copying in the check-in, and its reflection.
 */
export type LifeCountersTranslationKey =
  | 'lifeMetricTypeCounter'
  | 'lifeMetricTypeMood'
  | 'lifeMoodHelp'
  | 'lifeMoodNoCheckIn'
  | 'lifeValueCount'
  | 'lifeCounterSourcesInvalid'
  | 'lifeCounterCounts'
  | 'lifeCounterHelp'
  | 'lifeCounterTags'
  | 'lifeCounterTagsPlaceholder'
  | 'lifeCounterGroups'
  | 'lifeCounterGroupsPlaceholder'
  | 'lifeCounterLimits'
  | 'lifeCounterPeople'
  | 'lifeCounterNoPeople'
  | 'lifeCounterNoCheckIn'
  | 'lifeCounterSourceTags'
  | 'lifeCounterSourcePeople'
  | 'lifeCounterSourceGroups'
  | 'lifeCounterCountsWhat'
  | 'lifeCounterCountsNothing'
  | 'lifeCounterByHand'
  | 'lifeCellCounted'
  | 'lifeCellCountedRead'
  | 'lifeCellHasNotes'
  | 'lifeCellNotesTitle'
  | 'lifeCellNotesEmpty'
  | 'lifeCellNoteWriteLabel'
  | 'lifeEntryItemNoteOn'
  | 'lifeItemNotesTitle'
  | 'lifeItemNotesLabel'
  | 'lifeItemNotesEmpty'
  | 'lifeItemNoteWrite'
  | 'lifeItemNoteWriteTitle'
  | 'lifeItemNoteSaved'
  | 'lifeItemDuringTitle'
  | 'lifeItemDuringEmpty'
  | 'lifeClose'
  | 'lifeReflection'
  | 'lifeReflectionHelp'
  | 'lifeReflectionWrite'
  | 'lifeReflectionWriteAnother'
  | 'lifeReflectionTitle'
  | 'lifeReflectionText'
  | 'lifeReflectionHint'
  | 'lifeReflectionSave'
  | 'lifeReflectionSaved'
  | 'lifeReflectionRemoved'
  | 'lifeReflectionRemoveLabel'
  | 'lifeReflectionSaveFailed'
  | 'lifeReflectionRemoveFailed'
  | 'lifeCheckInCopy'
  | 'lifeCheckInCopyLabel'
  | 'lifeCheckInCopied_one'
  | 'lifeCheckInCopied_other'
  | 'lifeCheckInNothingToCopy'
  | 'lifeCheckInEarlier_one'
  | 'lifeCheckInEarlier_other'
  | 'lifeCheckInEarlierHelp';

export const lifeCountersTranslations: Record<Language, Record<LifeCountersTranslationKey, string>> = {
  en: {
    lifeMetricTypeCounter: 'Counter of entries',
    lifeMetricTypeMood: 'Journal mood',
    lifeMoodHelp: 'Your journal’s mood: each period’s value is the average of the moods of its entries, from Very low (1) to Very good (5). A period without a mood takes one by hand.',
    lifeMoodNoCheckIn: 'The check-in never asks for it: your entries’ moods give it.',
    lifeValueCount: 'A count is a whole number from 0.',
    lifeCounterSourcesInvalid: 'Choose what the counter counts: at least one tag, person or group, and at most 10 tags, 20 people and 5 groups.',
    lifeCounterCounts: 'What it counts',
    lifeCounterHelp: 'Each period you wrote in counts your entries carrying one of these tags, mentioning one of these people, or someone in one of these groups. A period without any entry takes a count you type in the grid.',
    lifeCounterTags: 'Tags',
    lifeCounterTagsPlaceholder: 'friends, dinner',
    lifeCounterGroups: 'Groups of people',
    lifeCounterGroupsPlaceholder: 'Family, Friends',
    lifeCounterLimits: 'Separated by commas. Up to {tags} tags, {groups} groups and {people} people.',
    lifeCounterPeople: 'People',
    lifeCounterNoPeople: 'Mention someone with @ in an entry, and they can be counted here.',
    lifeCounterNoCheckIn: 'A counter counts itself: the check-in does not ask for it.',
    lifeCounterSourceTags: 'tagged {tags}',
    lifeCounterSourcePeople: 'mentioning {people}',
    lifeCounterSourceGroups: 'mentioning someone in {groups}',
    lifeCounterCountsWhat: 'Counts your entries: {sources}.',
    lifeCounterCountsNothing: 'Counts nothing any more: choose a tag, a person or a group.',
    lifeCounterByHand: 'Periods you wrote in are counted from your entries; type a count in the others.',
    lifeCellCounted: 'Counted from your entries',
    lifeCellCountedRead: '{cell}: {value}, counted from your entries.',
    lifeCellHasNotes: 'Has notes.',
    lifeCellNotesTitle: 'Notes on {cell}',
    lifeCellNotesEmpty: 'No note on this value yet.',
    lifeCellNoteWriteLabel: 'Write a note on {cell}',
    lifeEntryItemNoteOn: 'About {value}, in Life tracking’s {area}',
    lifeItemNotesTitle: 'Entries about',
    lifeItemNotesLabel: 'Entries about {title}: {count}',
    lifeItemNotesEmpty: 'No entry about it yet.',
    lifeItemNoteWrite: 'Write about it',
    lifeItemNoteWriteTitle: 'An entry about this item',
    lifeItemNoteSaved: 'Entry saved and linked to the item.',
    lifeItemDuringTitle: 'Written during these days',
    lifeItemDuringEmpty: 'No other entry written during these days.',
    lifeClose: 'Close',
    lifeReflection: 'Reflection',
    lifeReflectionHelp: 'To end the check-in, a few words on how things are going, from the Life check-in template. It is saved as a private entry for today and kept with today’s check-in.',
    lifeReflectionWrite: 'Write a reflection',
    lifeReflectionWriteAnother: 'Write another reflection',
    lifeReflectionTitle: 'A reflection, from the {template} template',
    lifeReflectionText: 'Reflection',
    lifeReflectionHint: 'Saved as a private entry for {date}, in your default diary.',
    lifeReflectionSave: 'Save the reflection',
    lifeReflectionSaved: 'Reflection saved with today’s check-in.',
    lifeReflectionRemoved: 'Reflection let go; the entry stays in your journal.',
    lifeReflectionRemoveLabel: 'Unlink the reflection of {date} from the check-in; the entry stays in your journal',
    lifeReflectionSaveFailed: 'The reflection could not be saved.',
    lifeReflectionRemoveFailed: 'The reflection could not be let go.',
    lifeCheckInCopy: 'Copy last period’s values',
    lifeCheckInCopyLabel: 'Copy last period’s values into the empty fields of {period}',
    lifeCheckInCopied_one: '{count} value copied from last time: change it if needed.',
    lifeCheckInCopied_other: '{count} values copied from last time: change them if needed.',
    lifeCheckInNothingToCopy: 'Nothing to copy: last period has no value for these empty fields.',
    lifeCheckInEarlier_one: '{count} earlier period still empty',
    lifeCheckInEarlier_other: '{count} earlier periods still empty',
    lifeCheckInEarlierHelp: 'Older periods left without a value since January last year, the latest first: fill in what you remember.',
  },
  fr: {
    lifeMetricTypeCounter: 'Compteur d’entrées',
    lifeMetricTypeMood: 'Humeur du journal',
    lifeMoodHelp: 'L’humeur de votre journal : la valeur de chaque période est la moyenne des humeurs de ses entrées, de Très basse (1) à Très bonne (5). Une période sans humeur en prend une à la main.',
    lifeMoodNoCheckIn: 'Le point ne la demande jamais : les humeurs de vos entrées la donnent.',
    lifeValueCount: 'Un compte est un nombre entier à partir de 0.',
    lifeCounterSourcesInvalid: 'Choisissez ce que le compteur compte : au moins une étiquette, une personne ou un groupe, et au plus 10 étiquettes, 20 personnes et 5 groupes.',
    lifeCounterCounts: 'Ce qu’il compte',
    lifeCounterHelp: 'Chaque période où vous avez écrit compte vos entrées portant l’une de ces étiquettes, mentionnant l’une de ces personnes ou quelqu’un de l’un de ces groupes. Une période sans aucune entrée prend un compte que vous saisissez dans la grille.',
    lifeCounterTags: 'Étiquettes',
    lifeCounterTagsPlaceholder: 'amis, dîner',
    lifeCounterGroups: 'Groupes de personnes',
    lifeCounterGroupsPlaceholder: 'Famille, Amis',
    lifeCounterLimits: 'Séparés par des virgules. Jusqu’à {tags} étiquettes, {groups} groupes et {people} personnes.',
    lifeCounterPeople: 'Personnes',
    lifeCounterNoPeople: 'Mentionnez quelqu’un avec @ dans une entrée, et il pourra être compté ici.',
    lifeCounterNoCheckIn: 'Un compteur se compte lui-même : le point ne le demande pas.',
    lifeCounterSourceTags: 'étiquetées {tags}',
    lifeCounterSourcePeople: 'mentionnant {people}',
    lifeCounterSourceGroups: 'mentionnant quelqu’un de {groups}',
    lifeCounterCountsWhat: 'Compte vos entrées : {sources}.',
    lifeCounterCountsNothing: 'Ne compte plus rien : choisissez une étiquette, une personne ou un groupe.',
    lifeCounterByHand: 'Les périodes où vous avez écrit sont comptées depuis vos entrées ; saisissez un compte dans les autres.',
    lifeCellCounted: 'Compté depuis vos entrées',
    lifeCellCountedRead: '{cell} : {value}, compté depuis vos entrées.',
    lifeCellHasNotes: 'A des notes.',
    lifeCellNotesTitle: 'Notes sur {cell}',
    lifeCellNotesEmpty: 'Aucune note sur cette valeur pour l’instant.',
    lifeCellNoteWriteLabel: 'Écrire une note sur {cell}',
    lifeEntryItemNoteOn: 'À propos de {value}, dans le domaine {area} du suivi de vie',
    lifeItemNotesTitle: 'Entrées sur',
    lifeItemNotesLabel: 'Entrées sur {title} : {count}',
    lifeItemNotesEmpty: 'Aucune entrée à son sujet pour l’instant.',
    lifeItemNoteWrite: 'Écrire à son sujet',
    lifeItemNoteWriteTitle: 'Une entrée sur cet élément',
    lifeItemNoteSaved: 'Entrée enregistrée et liée à l’élément.',
    lifeItemDuringTitle: 'Écrites pendant ces jours',
    lifeItemDuringEmpty: 'Aucune autre entrée écrite pendant ces jours.',
    lifeClose: 'Fermer',
    lifeReflection: 'Réflexion',
    lifeReflectionHelp: 'Pour finir le point, quelques mots sur la façon dont les choses vont, à partir du modèle Bilan de vie. Elle est enregistrée comme entrée privée d’aujourd’hui et gardée avec le point du jour.',
    lifeReflectionWrite: 'Écrire une réflexion',
    lifeReflectionWriteAnother: 'Écrire une autre réflexion',
    lifeReflectionTitle: 'Une réflexion, à partir du modèle {template}',
    lifeReflectionText: 'Réflexion',
    lifeReflectionHint: 'Enregistrée comme entrée privée du {date}, dans votre journal par défaut.',
    lifeReflectionSave: 'Enregistrer la réflexion',
    lifeReflectionSaved: 'Réflexion enregistrée avec le point du jour.',
    lifeReflectionRemoved: 'Réflexion retirée ; l’entrée reste dans votre journal.',
    lifeReflectionRemoveLabel: 'Délier la réflexion du {date} du point ; l’entrée reste dans votre journal',
    lifeReflectionSaveFailed: 'La réflexion n’a pas pu être enregistrée.',
    lifeReflectionRemoveFailed: 'La réflexion n’a pas pu être retirée.',
    lifeCheckInCopy: 'Copier les valeurs de la période précédente',
    lifeCheckInCopyLabel: 'Copier les valeurs de la période précédente dans les champs vides de {period}',
    lifeCheckInCopied_one: '{count} valeur copiée de la dernière fois : modifiez-la si besoin.',
    lifeCheckInCopied_other: '{count} valeurs copiées de la dernière fois : modifiez-les si besoin.',
    lifeCheckInNothingToCopy: 'Rien à copier : la période précédente n’a pas de valeur pour ces champs vides.',
    lifeCheckInEarlier_one: '{count} période antérieure encore vide',
    lifeCheckInEarlier_other: '{count} périodes antérieures encore vides',
    lifeCheckInEarlierHelp: 'Les périodes plus anciennes restées sans valeur depuis janvier de l’an dernier, la plus récente d’abord : remplissez ce dont vous vous souvenez.',
  },
  es: {
    lifeMetricTypeCounter: 'Contador de entradas',
    lifeMetricTypeMood: 'Ánimo del diario',
    lifeMoodHelp: 'El ánimo de tu diario: el valor de cada periodo es la media de los estados de ánimo de sus entradas, de Muy bajo (1) a Muy bueno (5). Un periodo sin ánimo admite uno a mano.',
    lifeMoodNoCheckIn: 'La revisión nunca la pide: la dan los estados de ánimo de tus entradas.',
    lifeValueCount: 'Una cuenta es un número entero desde 0.',
    lifeCounterSourcesInvalid: 'Elige lo que cuenta el contador: al menos una etiqueta, una persona o un grupo, y como mucho 10 etiquetas, 20 personas y 5 grupos.',
    lifeCounterCounts: 'Lo que cuenta',
    lifeCounterHelp: 'Cada periodo en el que escribiste cuenta tus entradas con una de estas etiquetas, que mencionan a una de estas personas o a alguien de uno de estos grupos. Un periodo sin ninguna entrada toma una cuenta que escribes en la cuadrícula.',
    lifeCounterTags: 'Etiquetas',
    lifeCounterTagsPlaceholder: 'amigos, cena',
    lifeCounterGroups: 'Grupos de personas',
    lifeCounterGroupsPlaceholder: 'Familia, Amigos',
    lifeCounterLimits: 'Separados por comas. Hasta {tags} etiquetas, {groups} grupos y {people} personas.',
    lifeCounterPeople: 'Personas',
    lifeCounterNoPeople: 'Menciona a alguien con @ en una entrada y podrá contarse aquí.',
    lifeCounterNoCheckIn: 'Un contador se cuenta solo: el repaso no lo pide.',
    lifeCounterSourceTags: 'con la etiqueta {tags}',
    lifeCounterSourcePeople: 'que mencionan a {people}',
    lifeCounterSourceGroups: 'que mencionan a alguien de {groups}',
    lifeCounterCountsWhat: 'Cuenta tus entradas: {sources}.',
    lifeCounterCountsNothing: 'Ya no cuenta nada: elige una etiqueta, una persona o un grupo.',
    lifeCounterByHand: 'Los periodos en los que escribiste se cuentan desde tus entradas; escribe una cuenta en los demás.',
    lifeCellCounted: 'Contado desde tus entradas',
    lifeCellCountedRead: '{cell}: {value}, contado desde tus entradas.',
    lifeCellHasNotes: 'Tiene notas.',
    lifeCellNotesTitle: 'Notas sobre {cell}',
    lifeCellNotesEmpty: 'Aún no hay notas sobre este valor.',
    lifeCellNoteWriteLabel: 'Escribir una nota sobre {cell}',
    lifeEntryItemNoteOn: 'Sobre {value}, en el área {area} del seguimiento vital',
    lifeItemNotesTitle: 'Entradas sobre',
    lifeItemNotesLabel: 'Entradas sobre {title}: {count}',
    lifeItemNotesEmpty: 'Aún no hay entradas sobre esto.',
    lifeItemNoteWrite: 'Escribir sobre esto',
    lifeItemNoteWriteTitle: 'Una entrada sobre este elemento',
    lifeItemNoteSaved: 'Entrada guardada y vinculada al elemento.',
    lifeItemDuringTitle: 'Escritas durante esos días',
    lifeItemDuringEmpty: 'Ninguna otra entrada escrita durante esos días.',
    lifeClose: 'Cerrar',
    lifeReflection: 'Reflexión',
    lifeReflectionHelp: 'Para terminar el repaso, unas palabras sobre cómo van las cosas, a partir de la plantilla Balance de vida. Se guarda como entrada privada de hoy, junto al repaso del día.',
    lifeReflectionWrite: 'Escribir una reflexión',
    lifeReflectionWriteAnother: 'Escribir otra reflexión',
    lifeReflectionTitle: 'Una reflexión, a partir de la plantilla {template}',
    lifeReflectionText: 'Reflexión',
    lifeReflectionHint: 'Se guarda como entrada privada del {date}, en tu diario predeterminado.',
    lifeReflectionSave: 'Guardar la reflexión',
    lifeReflectionSaved: 'Reflexión guardada con el repaso de hoy.',
    lifeReflectionRemoved: 'Reflexión quitada; la entrada sigue en tu diario.',
    lifeReflectionRemoveLabel: 'Desvincular la reflexión del {date} del repaso; la entrada sigue en tu diario',
    lifeReflectionSaveFailed: 'No se pudo guardar la reflexión.',
    lifeReflectionRemoveFailed: 'No se pudo quitar la reflexión.',
    lifeCheckInCopy: 'Copiar los valores del periodo anterior',
    lifeCheckInCopyLabel: 'Copiar los valores del periodo anterior en los campos vacíos de {period}',
    lifeCheckInCopied_one: '{count} valor copiado de la última vez: cámbialo si hace falta.',
    lifeCheckInCopied_other: '{count} valores copiados de la última vez: cámbialos si hace falta.',
    lifeCheckInNothingToCopy: 'Nada que copiar: el periodo anterior no tiene valor para estos campos vacíos.',
    lifeCheckInEarlier_one: '{count} periodo anterior aún vacío',
    lifeCheckInEarlier_other: '{count} periodos anteriores aún vacíos',
    lifeCheckInEarlierHelp: 'Los periodos más antiguos sin valor desde enero del año pasado, el más reciente primero: rellena lo que recuerdes.',
  },
};
