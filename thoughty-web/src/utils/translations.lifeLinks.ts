import type { Language } from './translations';

/**
 * Life tracking's links to the journal and its check-in (ADR 0029 › Links and check-ins, slice 7): notes on values, an
 * area's diary and tags, the periodic check-in and its reminder.
 */
export type LifeLinksTranslationKey =
  | 'lifeMetricCheckIn'
  | 'lifeNotes'
  | 'lifeNotesHelp'
  | 'lifeNotesEmpty'
  | 'lifeNoteWrite'
  | 'lifeNoteWriteTitle'
  | 'lifeNoteWholeArea'
  | 'lifeNotePeriodKind'
  | 'lifeNotePeriod'
  | 'lifeNoteText'
  | 'lifeNoteTextPlaceholder'
  | 'lifeNoteTextRequired'
  | 'lifeNoteHint'
  | 'lifeNoteSave'
  | 'lifeNoteSaved'
  | 'lifeNoteSaveFailed'
  | 'lifeNoteUntitled'
  | 'lifeNoteUnlink'
  | 'lifeNoteUnlinkLabel'
  | 'lifeNoteUnlinked'
  | 'lifeNoteUnlinkFailed'
  | 'lifeNoteAdd'
  | 'lifeNoteAddLabel'
  | 'lifeNoteOn'
  | 'lifeEntryNoteOn'
  | 'lifeAreaEntries'
  | 'lifeAreaEntriesNone'
  | 'lifeAreaEntriesFrom'
  | 'lifeAreaEntriesDiaryGone'
  | 'lifeAreaEntriesChoose'
  | 'lifeAreaEntriesChooseTitle'
  | 'lifeAreaDiary'
  | 'lifeAreaNoDiary'
  | 'lifeAreaTags'
  | 'lifeAreaTagsPlaceholder'
  | 'lifeAreaTagsHint'
  | 'lifeAreaTagsInvalid'
  | 'lifeAreaEntriesSaved'
  | 'lifeAreaEntriesEmpty'
  | 'lifeAreaEntriesMore'
  | 'lifeAreaEntriesFailed'
  | 'lifeCheckInTitle'
  | 'lifeCheckInDay'
  | 'lifeCheckInHelp'
  | 'lifeCheckInNothing'
  | 'lifeCheckInDone'
  | 'lifeCheckInMissing'
  | 'lifeCheckInMissingHelp'
  | 'lifeCheckInToday'
  | 'lifeCheckInThisWeek'
  | 'lifeCheckInThisMonth'
  | 'lifeCheckInThisQuarter'
  | 'lifeCheckInThisYear'
  | 'lifeCheckInReminder'
  | 'lifeCheckInReminderHelp'
  | 'lifeCheckInReminderEmail'
  | 'lifeCheckInReminderPush'
  | 'lifeCheckInReminderPushUnavailable'
  | 'lifeCheckInReminderNext'
  | 'lifeCheckInReminderOn'
  | 'lifeCheckInReminderOff'
  | 'lifeCheckInReminderLoadFailed'
  | 'lifeCheckInReminderSaveFailed'
  | 'lifeCheckInUnsubscribed';

export const lifeLinksTranslations: Record<Language, Record<LifeLinksTranslationKey, string>> = {
  en: {
    lifeMetricCheckIn: 'Ask for it in the check-in',
    lifeNotes: 'Notes',
    lifeNotesHelp: 'A note is a journal entry about one value: what lay behind a score, or what happened that month. It stays in your journal, linked back to the value.',
    lifeNotesEmpty: 'No notes on this area’s values yet.',
    lifeNoteWrite: 'Write a note',
    lifeNoteWriteTitle: 'A note on a value or period',
    lifeNoteWholeArea: 'Whole area (not one metric)',
    lifeNotePeriodKind: 'Period kind',
    lifeNotePeriod: 'Period',
    lifeNoteText: 'Note',
    lifeNoteTextPlaceholder: 'What lay behind this value?',
    lifeNoteTextRequired: 'Write a few words first.',
    lifeNoteHint: 'Saved as a private entry for today, in the area’s diary if it has one.',
    lifeNoteSave: 'Save the note',
    lifeNoteSaved: 'Note saved on {value}.',
    lifeNoteSaveFailed: 'The note could not be saved.',
    lifeNoteUntitled: 'Entry of {date}',
    lifeNoteUnlink: 'Unlink',
    lifeNoteUnlinkLabel: 'Unlink this note from {value}; the entry stays in your journal',
    lifeNoteUnlinked: 'Note unlinked; the entry stays in your journal.',
    lifeNoteUnlinkFailed: 'The note could not be unlinked.',
    lifeNoteAdd: 'Add a note',
    lifeNoteAddLabel: 'Add a note on {value}',
    lifeNoteOn: 'A note on {value}',
    lifeEntryNoteOn: 'A note on {value}, in Life tracking’s {area}',
    lifeAreaEntries: 'Entries',
    lifeAreaEntriesNone: 'Link this area to a diary or to tags, and their entries show here, next to its metrics.',
    lifeAreaEntriesFrom: 'Your entries from {sources}.',
    lifeAreaEntriesDiaryGone: 'its tags',
    lifeAreaEntriesChoose: 'Choose the diary and tags',
    lifeAreaEntriesChooseTitle: 'Entries shown in {name}',
    lifeAreaDiary: 'Diary',
    lifeAreaNoDiary: 'No diary',
    lifeAreaTags: 'Tags',
    lifeAreaTagsPlaceholder: 'sport, sleep',
    lifeAreaTagsHint: 'Separated by commas, as you write them in your entries. Entries in the diary or with any of these tags show.',
    lifeAreaTagsInvalid: 'Choose at most {count} tags of up to {length} characters.',
    lifeAreaEntriesSaved: 'The area’s diary and tags are saved.',
    lifeAreaEntriesEmpty: 'No entries in this diary or with these tags yet.',
    lifeAreaEntriesMore: 'Show more entries',
    lifeAreaEntriesFailed: 'The area’s entries could not be loaded.',
    lifeCheckInTitle: 'Check-in',
    lifeCheckInDay: 'Today is {date}.',
    lifeCheckInHelp: 'Everything due across your areas, in one place. Type each value and press Enter to go to the next one; each value saves as you leave it. Leave a value empty for no data, or type n/a when it does not apply.',
    lifeCheckInNothing: 'Nothing is due: no metric the check-in asks for is tracked in these periods.',
    lifeCheckInDone: 'Everything due is filled in.',
    lifeCheckInMissing: 'Still empty from last time',
    lifeCheckInMissingHelp: 'The periods just before these ones, left without a value.',
    lifeCheckInToday: 'Today, {period}',
    lifeCheckInThisWeek: 'This week, {period}',
    lifeCheckInThisMonth: 'This month, {period}',
    lifeCheckInThisQuarter: 'This quarter, {period}',
    lifeCheckInThisYear: 'This year, {period}',
    lifeCheckInReminder: 'Reminder',
    lifeCheckInReminderHelp: 'A reminder at the hour you choose, only on a day a period you track ends without its values. It follows quiet mode, which leaves out how many values wait.',
    lifeCheckInReminderEmail: 'By email',
    lifeCheckInReminderPush: 'On my devices with reminders on',
    lifeCheckInReminderPushUnavailable: 'To be reminded on a device, turn reminders on for it in Profile › Writing reminder on this device.',
    lifeCheckInReminderNext: 'Next look: {date}.',
    lifeCheckInReminderOn: 'Check-in reminder on.',
    lifeCheckInReminderOff: 'Check-in reminder off.',
    lifeCheckInReminderLoadFailed: 'The check-in reminder could not be loaded.',
    lifeCheckInReminderSaveFailed: 'The check-in reminder could not be saved.',
    lifeCheckInUnsubscribed: 'You will no longer receive check-in reminder emails. Its notifications on your devices, if on, stay as they are.',
  },
  fr: {
    lifeMetricCheckIn: 'Le demander lors du point',
    lifeNotes: 'Notes',
    lifeNotesHelp: 'Une note est une entrée du journal sur une valeur : ce qui se cache derrière une note, ou ce qui s’est passé ce mois-là. Elle reste dans votre journal, liée à la valeur.',
    lifeNotesEmpty: 'Aucune note sur les valeurs de ce domaine pour l’instant.',
    lifeNoteWrite: 'Écrire une note',
    lifeNoteWriteTitle: 'Une note sur une valeur ou une période',
    lifeNoteWholeArea: 'Tout le domaine (sans indicateur)',
    lifeNotePeriodKind: 'Type de période',
    lifeNotePeriod: 'Période',
    lifeNoteText: 'Note',
    lifeNoteTextPlaceholder: 'Qu’y avait-il derrière cette valeur ?',
    lifeNoteTextRequired: 'Écrivez d’abord quelques mots.',
    lifeNoteHint: 'Enregistrée comme entrée privée d’aujourd’hui, dans le journal du domaine s’il en a un.',
    lifeNoteSave: 'Enregistrer la note',
    lifeNoteSaved: 'Note enregistrée sur {value}.',
    lifeNoteSaveFailed: 'La note n’a pas pu être enregistrée.',
    lifeNoteUntitled: 'Entrée du {date}',
    lifeNoteUnlink: 'Délier',
    lifeNoteUnlinkLabel: 'Délier cette note de {value} ; l’entrée reste dans votre journal',
    lifeNoteUnlinked: 'Note déliée ; l’entrée reste dans votre journal.',
    lifeNoteUnlinkFailed: 'La note n’a pas pu être déliée.',
    lifeNoteAdd: 'Ajouter une note',
    lifeNoteAddLabel: 'Ajouter une note sur {value}',
    lifeNoteOn: 'Une note sur {value}',
    lifeEntryNoteOn: 'Une note sur {value}, dans le domaine {area} du suivi de vie',
    lifeAreaEntries: 'Entrées',
    lifeAreaEntriesNone: 'Liez ce domaine à un journal ou à des étiquettes, et leurs entrées s’affichent ici, à côté de ses indicateurs.',
    lifeAreaEntriesFrom: 'Vos entrées de {sources}.',
    lifeAreaEntriesDiaryGone: 'ses étiquettes',
    lifeAreaEntriesChoose: 'Choisir le journal et les étiquettes',
    lifeAreaEntriesChooseTitle: 'Entrées affichées dans {name}',
    lifeAreaDiary: 'Journal',
    lifeAreaNoDiary: 'Aucun journal',
    lifeAreaTags: 'Étiquettes',
    lifeAreaTagsPlaceholder: 'sport, sommeil',
    lifeAreaTagsHint: 'Séparées par des virgules, comme vous les écrivez dans vos entrées. Les entrées du journal ou portant l’une de ces étiquettes s’affichent.',
    lifeAreaTagsInvalid: 'Choisissez au plus {count} étiquettes d’au plus {length} caractères.',
    lifeAreaEntriesSaved: 'Le journal et les étiquettes du domaine sont enregistrés.',
    lifeAreaEntriesEmpty: 'Aucune entrée dans ce journal ou avec ces étiquettes pour l’instant.',
    lifeAreaEntriesMore: 'Afficher plus d’entrées',
    lifeAreaEntriesFailed: 'Les entrées du domaine n’ont pas pu être chargées.',
    lifeCheckInTitle: 'Point',
    lifeCheckInDay: 'Nous sommes le {date}.',
    lifeCheckInHelp: 'Tout ce qui est à remplir dans vos domaines, au même endroit. Saisissez chaque valeur et appuyez sur Entrée pour passer à la suivante ; chaque valeur s’enregistre quand vous la quittez. Laissez une valeur vide s’il n’y a pas de donnée, ou saisissez s.o. si elle ne s’applique pas.',
    lifeCheckInNothing: 'Rien à remplir : aucun indicateur demandé lors du point n’est suivi sur ces périodes.',
    lifeCheckInDone: 'Tout ce qui était à remplir l’est.',
    lifeCheckInMissing: 'Encore vide depuis la dernière fois',
    lifeCheckInMissingHelp: 'Les périodes juste avant celles-ci, restées sans valeur.',
    lifeCheckInToday: 'Aujourd’hui, {period}',
    lifeCheckInThisWeek: 'Cette semaine, {period}',
    lifeCheckInThisMonth: 'Ce mois-ci, {period}',
    lifeCheckInThisQuarter: 'Ce trimestre, {period}',
    lifeCheckInThisYear: 'Cette année, {period}',
    lifeCheckInReminder: 'Rappel',
    lifeCheckInReminderHelp: 'Un rappel à l’heure de votre choix, seulement un jour où une période suivie se termine sans ses valeurs. Il suit le mode discret, qui omet le nombre de valeurs en attente.',
    lifeCheckInReminderEmail: 'Par e-mail',
    lifeCheckInReminderPush: 'Sur mes appareils où les rappels sont activés',
    lifeCheckInReminderPushUnavailable: 'Pour recevoir le rappel sur un appareil, activez-y les rappels dans Profil › Rappel d’écriture sur cet appareil.',
    lifeCheckInReminderNext: 'Prochain passage : {date}.',
    lifeCheckInReminderOn: 'Rappel du point activé.',
    lifeCheckInReminderOff: 'Rappel du point désactivé.',
    lifeCheckInReminderLoadFailed: 'Le rappel du point n’a pas pu être chargé.',
    lifeCheckInReminderSaveFailed: 'Le rappel du point n’a pas pu être enregistré.',
    lifeCheckInUnsubscribed: 'Vous ne recevrez plus les e-mails de rappel du point. Ses notifications sur vos appareils, si elles sont activées, restent telles quelles.',
  },
  es: {
    lifeMetricCheckIn: 'Pedirlo en el repaso',
    lifeNotes: 'Notas',
    lifeNotesHelp: 'Una nota es una entrada del diario sobre un valor: lo que hubo detrás de una puntuación, o lo que pasó ese mes. Se queda en tu diario, vinculada al valor.',
    lifeNotesEmpty: 'Todavía no hay notas sobre los valores de este ámbito.',
    lifeNoteWrite: 'Escribir una nota',
    lifeNoteWriteTitle: 'Una nota sobre un valor o periodo',
    lifeNoteWholeArea: 'Todo el ámbito (sin indicador)',
    lifeNotePeriodKind: 'Tipo de periodo',
    lifeNotePeriod: 'Periodo',
    lifeNoteText: 'Nota',
    lifeNoteTextPlaceholder: '¿Qué hubo detrás de este valor?',
    lifeNoteTextRequired: 'Escribe primero unas palabras.',
    lifeNoteHint: 'Se guarda como entrada privada de hoy, en el diario del ámbito si tiene uno.',
    lifeNoteSave: 'Guardar la nota',
    lifeNoteSaved: 'Nota guardada sobre {value}.',
    lifeNoteSaveFailed: 'No se pudo guardar la nota.',
    lifeNoteUntitled: 'Entrada del {date}',
    lifeNoteUnlink: 'Desvincular',
    lifeNoteUnlinkLabel: 'Desvincular esta nota de {value}; la entrada se queda en tu diario',
    lifeNoteUnlinked: 'Nota desvinculada; la entrada se queda en tu diario.',
    lifeNoteUnlinkFailed: 'No se pudo desvincular la nota.',
    lifeNoteAdd: 'Añadir una nota',
    lifeNoteAddLabel: 'Añadir una nota sobre {value}',
    lifeNoteOn: 'Una nota sobre {value}',
    lifeEntryNoteOn: 'Una nota sobre {value}, en el ámbito {area} del seguimiento vital',
    lifeAreaEntries: 'Entradas',
    lifeAreaEntriesNone: 'Vincula este ámbito a un diario o a etiquetas, y sus entradas aparecen aquí, junto a sus indicadores.',
    lifeAreaEntriesFrom: 'Tus entradas de {sources}.',
    lifeAreaEntriesDiaryGone: 'sus etiquetas',
    lifeAreaEntriesChoose: 'Elegir el diario y las etiquetas',
    lifeAreaEntriesChooseTitle: 'Entradas que muestra {name}',
    lifeAreaDiary: 'Diario',
    lifeAreaNoDiary: 'Ningún diario',
    lifeAreaTags: 'Etiquetas',
    lifeAreaTagsPlaceholder: 'deporte, sueño',
    lifeAreaTagsHint: 'Separadas por comas, como las escribes en tus entradas. Aparecen las entradas del diario o con cualquiera de estas etiquetas.',
    lifeAreaTagsInvalid: 'Elige como mucho {count} etiquetas de hasta {length} caracteres.',
    lifeAreaEntriesSaved: 'El diario y las etiquetas del ámbito están guardados.',
    lifeAreaEntriesEmpty: 'Todavía no hay entradas en este diario ni con estas etiquetas.',
    lifeAreaEntriesMore: 'Mostrar más entradas',
    lifeAreaEntriesFailed: 'No se pudieron cargar las entradas del ámbito.',
    lifeCheckInTitle: 'Repaso',
    lifeCheckInDay: 'Hoy es {date}.',
    lifeCheckInHelp: 'Todo lo que toca rellenar en tus ámbitos, en un solo lugar. Escribe cada valor y pulsa Intro para pasar al siguiente; cada valor se guarda al salir de él. Deja un valor vacío si no hay datos, o escribe n/a si no corresponde.',
    lifeCheckInNothing: 'No hay nada que rellenar: ningún indicador que pida el repaso se sigue en estos periodos.',
    lifeCheckInDone: 'Todo lo que tocaba está rellenado.',
    lifeCheckInMissing: 'Aún vacío desde la última vez',
    lifeCheckInMissingHelp: 'Los periodos justo anteriores a estos, que quedaron sin valor.',
    lifeCheckInToday: 'Hoy, {period}',
    lifeCheckInThisWeek: 'Esta semana, {period}',
    lifeCheckInThisMonth: 'Este mes, {period}',
    lifeCheckInThisQuarter: 'Este trimestre, {period}',
    lifeCheckInThisYear: 'Este año, {period}',
    lifeCheckInReminder: 'Recordatorio',
    lifeCheckInReminderHelp: 'Un recordatorio a la hora que elijas, solo un día en que termina un periodo que sigues sin sus valores. Sigue el modo discreto, que omite cuántos valores esperan.',
    lifeCheckInReminderEmail: 'Por correo',
    lifeCheckInReminderPush: 'En mis dispositivos con recordatorios activados',
    lifeCheckInReminderPushUnavailable: 'Para recibirlo en un dispositivo, activa allí los recordatorios en Perfil › Recordatorio de escritura en este dispositivo.',
    lifeCheckInReminderNext: 'Próxima revisión: {date}.',
    lifeCheckInReminderOn: 'Recordatorio del repaso activado.',
    lifeCheckInReminderOff: 'Recordatorio del repaso desactivado.',
    lifeCheckInReminderLoadFailed: 'No se pudo cargar el recordatorio del repaso.',
    lifeCheckInReminderSaveFailed: 'No se pudo guardar el recordatorio del repaso.',
    lifeCheckInUnsubscribed: 'Ya no recibirás los correos del recordatorio del repaso. Sus notificaciones en tus dispositivos, si están activadas, siguen igual.',
  },
};
