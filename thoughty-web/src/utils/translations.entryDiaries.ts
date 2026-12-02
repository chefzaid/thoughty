import type { Language } from './translations';

/** An entry in several diaries (ADR 0027): the "Also in…" picker, its badges, the bulk action and deleting a diary. */
export type EntryDiariesTranslationKey =
  | "alsoInAction"
  | "alsoInTitle"
  | "alsoInHome"
  | "alsoInChoices"
  | "alsoInNone"
  | "alsoInLockedDiary"
  | "alsoInSharedTag"
  | "alsoInSharedWarning"
  | "alsoInLockedEntry"
  | "alsoInSave"
  | "alsoInSaveFailed"
  | "alsoInTooMany"
  | "alsoInLabel"
  | "alsoInComposer_one"
  | "alsoInComposer_other"
  | "alsoInLinkedNote"
  | "bulkAlsoIn"
  | "bulkAlsoInTitle"
  | "bulkAlsoInDiary"
  | "bulkAlsoInChooseDiary"
  | "bulkAlsoInAdd"
  | "bulkAlsoInRemove"
  | "bulkAlsoInAdded_one"
  | "bulkAlsoInAdded_other"
  | "bulkAlsoInRemoved_one"
  | "bulkAlsoInRemoved_other"
  | "bulkAlsoInSkipped_one"
  | "bulkAlsoInSkipped_other"
  | "deleteDiaryCounting"
  | "deleteDiaryNamed"
  | "deleteDiaryAlsoElsewhere_one"
  | "deleteDiaryAlsoElsewhere_other"
  | "deleteDiaryOnlyHere_one"
  | "deleteDiaryOnlyHere_other"
  | "deleteDiaryMove_one"
  | "deleteDiaryMove_other"
  | "deleteDiaryBin_one"
  | "deleteDiaryBin_other"
  | "deleteDiaryKeep_one"
  | "deleteDiaryKeep_other"
  | "deleteDiaryEverywhere_one"
  | "deleteDiaryEverywhere_other";

export const entryDiariesTranslations: Record<Language, Record<EntryDiariesTranslationKey, string>> = {
  en: {
    alsoInAction: "Also in…",
    alsoInTitle: "Also show this entry in",
    alsoInHome: "Written in {diary}, its home: its visibility, AI, lock and sharing stay that diary’s.",
    alsoInChoices: "Other diaries",
    alsoInNone: "You have no other diary to show it in.",
    alsoInLockedDiary: "Locked: keeps to itself",
    alsoInSharedTag: "Shared",
    alsoInSharedWarning: "Everyone in {diaries} will see this entry. Only you can change it.",
    alsoInLockedEntry: "A locked or sealed entry stays out of shared diaries.",
    alsoInSave: "Save",
    alsoInSaveFailed: "The diaries could not be saved. Try again.",
    alsoInTooMany: "An entry can be in at most 10 other diaries.",
    alsoInLabel: "Also in",
    alsoInComposer_one: "Also in {count} diary",
    alsoInComposer_other: "Also in {count} diaries",
    alsoInLinkedNote: "{username} shows this entry here. Only they can change it.",
    bulkAlsoIn: "Also in…",
    bulkAlsoInTitle: "Show the selected entries in another diary",
    bulkAlsoInDiary: "Diary",
    bulkAlsoInChooseDiary: "Choose a diary first.",
    bulkAlsoInAdd: "Add to this diary",
    bulkAlsoInRemove: "Remove from this diary",
    bulkAlsoInAdded_one: "{count} entry added to {diary}.",
    bulkAlsoInAdded_other: "{count} entries added to {diary}.",
    bulkAlsoInRemoved_one: "{count} entry removed from {diary}.",
    bulkAlsoInRemoved_other: "{count} entries removed from {diary}.",
    bulkAlsoInSkipped_one: "{count} entry stayed as it was: already there, written there, locked, sealed or in your memoir.",
    bulkAlsoInSkipped_other: "{count} entries stayed as they were: already there, written there, locked, sealed or in your memoir.",
    deleteDiaryCounting: "Counting its entries…",
    deleteDiaryNamed: "“{name}” will be deleted.",
    deleteDiaryAlsoElsewhere_one: "{count} of your entries in “{name}” is also in other diaries.",
    deleteDiaryAlsoElsewhere_other: "{count} of your entries in “{name}” are also in other diaries.",
    deleteDiaryOnlyHere_one: "{count} of your entries is only in “{name}”.",
    deleteDiaryOnlyHere_other: "{count} of your entries are only in “{name}”.",
    deleteDiaryMove_one: "Move it to your default diary: {count} entry is kept",
    deleteDiaryMove_other: "Move them to your default diary: {count} entries are kept",
    deleteDiaryBin_one: "Delete it: {count} entry goes to the recycle bin",
    deleteDiaryBin_other: "Delete them: {count} entries go to the recycle bin",
    deleteDiaryKeep_one: "Remove it from “{name}” only: {count} entry stays in its other diaries",
    deleteDiaryKeep_other: "Remove them from “{name}” only: {count} entries stay in their other diaries",
    deleteDiaryEverywhere_one: "Delete it everywhere: {count} entry goes to the recycle bin",
    deleteDiaryEverywhere_other: "Delete them everywhere: {count} entries go to the recycle bin",
  },
  fr: {
    alsoInAction: "Aussi dans…",
    alsoInTitle: "Montrer aussi cette entrée dans",
    alsoInHome: "Écrite dans {diary}, son journal d’origine : sa visibilité, l’IA, le verrou et le partage restent ceux de ce journal.",
    alsoInChoices: "Autres journaux",
    alsoInNone: "Vous n’avez pas d’autre journal où la montrer.",
    alsoInLockedDiary: "Verrouillé : il garde ses entrées pour lui",
    alsoInSharedTag: "Partagé",
    alsoInSharedWarning: "Tous les membres de {diaries} verront cette entrée. Personne d’autre que vous ne pourra la modifier.",
    alsoInLockedEntry: "Une entrée verrouillée ou scellée reste hors des journaux partagés.",
    alsoInSave: "Enregistrer",
    alsoInSaveFailed: "Les journaux n’ont pas pu être enregistrés. Réessayez.",
    alsoInTooMany: "Une entrée peut être dans 10 autres journaux au plus.",
    alsoInLabel: "Aussi dans",
    alsoInComposer_one: "Aussi dans {count} journal",
    alsoInComposer_other: "Aussi dans {count} journaux",
    alsoInLinkedNote: "{username} montre cette entrée ici. Seul l’auteur peut la modifier.",
    bulkAlsoIn: "Aussi dans…",
    bulkAlsoInTitle: "Montrer les entrées choisies dans un autre journal",
    bulkAlsoInDiary: "Journal",
    bulkAlsoInChooseDiary: "Choisissez d’abord un journal.",
    bulkAlsoInAdd: "Ajouter à ce journal",
    bulkAlsoInRemove: "Retirer de ce journal",
    bulkAlsoInAdded_one: "{count} entrée ajoutée à {diary}.",
    bulkAlsoInAdded_other: "{count} entrées ajoutées à {diary}.",
    bulkAlsoInRemoved_one: "{count} entrée retirée de {diary}.",
    bulkAlsoInRemoved_other: "{count} entrées retirées de {diary}.",
    bulkAlsoInSkipped_one: "{count} entrée est restée telle quelle : déjà là, écrite là, verrouillée, scellée ou dans vos mémoires.",
    bulkAlsoInSkipped_other: "{count} entrées sont restées telles quelles : déjà là, écrites là, verrouillées, scellées ou dans vos mémoires.",
    deleteDiaryCounting: "Décompte de ses entrées…",
    deleteDiaryNamed: "« {name} » sera supprimé.",
    deleteDiaryAlsoElsewhere_one: "{count} de vos entrées de « {name} » est aussi dans d’autres journaux.",
    deleteDiaryAlsoElsewhere_other: "{count} de vos entrées de « {name} » sont aussi dans d’autres journaux.",
    deleteDiaryOnlyHere_one: "{count} de vos entrées n’est que dans « {name} ».",
    deleteDiaryOnlyHere_other: "{count} de vos entrées ne sont que dans « {name} ».",
    deleteDiaryMove_one: "La déplacer vers votre journal par défaut : {count} entrée est conservée",
    deleteDiaryMove_other: "Les déplacer vers votre journal par défaut : {count} entrées sont conservées",
    deleteDiaryBin_one: "La supprimer : {count} entrée va dans la corbeille",
    deleteDiaryBin_other: "Les supprimer : {count} entrées vont dans la corbeille",
    deleteDiaryKeep_one: "La retirer de « {name} » seulement : {count} entrée reste dans ses autres journaux",
    deleteDiaryKeep_other: "Les retirer de « {name} » seulement : {count} entrées restent dans leurs autres journaux",
    deleteDiaryEverywhere_one: "La supprimer partout : {count} entrée va dans la corbeille",
    deleteDiaryEverywhere_other: "Les supprimer partout : {count} entrées vont dans la corbeille",
  },
  es: {
    alsoInAction: "También en…",
    alsoInTitle: "Mostrar también esta entrada en",
    alsoInHome:
      "Escrita en {diary}, su diario de origen: su visibilidad, su IA, su bloqueo y su forma de compartir siguen siendo los de ese diario.",
    alsoInChoices: "Otros diarios",
    alsoInNone: "No tienes otro diario en el que mostrarla.",
    alsoInLockedDiary: "Bloqueado: se queda aparte",
    alsoInSharedTag: "Compartido",
    alsoInSharedWarning: "Todos en {diaries} verán esta entrada. Solo tú puedes cambiarla.",
    alsoInLockedEntry: "Una entrada bloqueada o sellada queda fuera de los diarios compartidos.",
    alsoInSave: "Guardar",
    alsoInSaveFailed: "No se pudieron guardar los diarios. Vuelve a intentarlo.",
    alsoInTooMany: "Una entrada puede estar como máximo en otros 10 diarios.",
    alsoInLabel: "También en",
    alsoInComposer_one: "También en {count} diario",
    alsoInComposer_other: "También en {count} diarios",
    alsoInLinkedNote: "{username} muestra esta entrada aquí. Solo esa persona puede cambiarla.",
    bulkAlsoIn: "También en…",
    bulkAlsoInTitle: "Mostrar las entradas seleccionadas en otro diario",
    bulkAlsoInDiary: "Diario",
    bulkAlsoInChooseDiary: "Elige primero un diario.",
    bulkAlsoInAdd: "Añadir a este diario",
    bulkAlsoInRemove: "Quitar de este diario",
    bulkAlsoInAdded_one: "{count} entrada añadida a {diary}.",
    bulkAlsoInAdded_other: "{count} entradas añadidas a {diary}.",
    bulkAlsoInRemoved_one: "{count} entrada quitada de {diary}.",
    bulkAlsoInRemoved_other: "{count} entradas quitadas de {diary}.",
    bulkAlsoInSkipped_one:
      "{count} entrada se quedó como estaba: ya estaba allí, se escribió allí, está bloqueada, sellada o en tus memorias.",
    bulkAlsoInSkipped_other:
      "{count} entradas se quedaron como estaban: ya estaban allí, se escribieron allí, están bloqueadas, selladas o en tus memorias.",
    deleteDiaryCounting: "Contando sus entradas…",
    deleteDiaryNamed: "Se eliminará «{name}».",
    deleteDiaryAlsoElsewhere_one: "{count} de tus entradas de «{name}» también está en otros diarios.",
    deleteDiaryAlsoElsewhere_other: "{count} de tus entradas de «{name}» también están en otros diarios.",
    deleteDiaryOnlyHere_one: "{count} de tus entradas solo está en «{name}».",
    deleteDiaryOnlyHere_other: "{count} de tus entradas solo están en «{name}».",
    deleteDiaryMove_one: "Moverla a tu diario predeterminado: se conserva {count} entrada",
    deleteDiaryMove_other: "Moverlas a tu diario predeterminado: se conservan {count} entradas",
    deleteDiaryBin_one: "Eliminarla: {count} entrada va a la papelera",
    deleteDiaryBin_other: "Eliminarlas: {count} entradas van a la papelera",
    deleteDiaryKeep_one: "Quitarla solo de «{name}»: {count} entrada se queda en sus otros diarios",
    deleteDiaryKeep_other: "Quitarlas solo de «{name}»: {count} entradas se quedan en sus otros diarios",
    deleteDiaryEverywhere_one: "Eliminarla en todas partes: {count} entrada va a la papelera",
    deleteDiaryEverywhere_other: "Eliminarlas en todas partes: {count} entradas van a la papelera",
  },
};
