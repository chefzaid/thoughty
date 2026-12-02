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
};
