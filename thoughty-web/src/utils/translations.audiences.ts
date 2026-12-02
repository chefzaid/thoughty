import type { Language } from './translations';

/** Entries shared with selected people: the visibility, the dialog choosing who reads them, and the lists of followers. */
export type AudiencesTranslationKey =
  | 'selected'
  | 'selectedPeople'
  | 'selectedTooltip'
  | 'shareWithSelected'
  | 'bulkShareWithSelected'
  | 'feedSharedWithYou'
  | 'audienceDialogTitle'
  | 'audienceDialogRule'
  | 'audienceLists'
  | 'audiencePeople'
  | 'audienceNoLists'
  | 'audienceNoFollowers'
  | 'audienceLoadError'
  | 'audienceSave'
  | 'audienceSaving'
  | 'audienceSaveError'
  | 'audienceMakePrivate'
  | 'readerListMemberCount_one'
  | 'readerListMemberCount_other'
  | 'discussWithSomeoneSelectedRule'
  | 'discussWithSomeoneNoReaders'
  | 'readerLists'
  | 'readerListsDescription'
  | 'readerListsLoadError'
  | 'readerListsEmpty'
  | 'readerListNoMembers'
  | 'readerListEntryCount_one'
  | 'readerListEntryCount_other'
  | 'readerListNew'
  | 'readerListEdit'
  | 'readerListEditTitle'
  | 'readerListDelete'
  | 'readerListDeleteTitle'
  | 'readerListDeleteUnused'
  | 'readerListDeleteInUse_one'
  | 'readerListDeleteInUse_other'
  | 'readerListDeleteError'
  | 'readerListSaveError'
  | 'readerListName'
  | 'readerListNamePlaceholder'
  | 'readerListNameRequired'
  | 'readerListMembers'
  | 'readerListSave'
  | 'readerListCreate';

export const audiencesTranslations: Record<Language, Record<AudiencesTranslationKey, string>> = {
  en: {
    selected: 'Selected people',
    selectedPeople: 'Selected people',
    selectedTooltip: 'Selected people - only the followers you chose can see',
    shareWithSelected: 'Share with selected people',
    bulkShareWithSelected: 'Share with selected people',
    feedSharedWithYou: 'Shared with you',
    audienceDialogTitle: 'Share with selected people',
    audienceDialogRule:
      'Only the approved followers you choose read this entry in Thoughty. No one is told they were left out, and the people you choose never see who else you chose.',
    audienceLists: 'Your lists',
    audiencePeople: 'Approved followers',
    audienceNoLists: 'No lists yet. You can make one in Profile, under Public entries.',
    audienceNoFollowers: 'No approved followers yet: an entry can be shared only with people who follow you.',
    audienceLoadError: 'Who you can share with could not be loaded. Try again.',
    audienceSave: 'Share',
    audienceSaving: 'Saving...',
    audienceSaveError: 'Who this entry is shared with could not be saved. Try again.',
    audienceMakePrivate: 'Make private',
    readerListMemberCount_one: '{count} person',
    readerListMemberCount_other: '{count} people',
    discussWithSomeoneSelectedRule:
      'This entry is shared with selected people: it can go only to one of them you follow who follows you back, or to a group whose other members are all among them.',
    discussWithSomeoneNoReaders: 'None of the people this entry is shared with is a writer you follow who follows you back.',
    readerLists: 'Lists of followers',
    readerListsDescription:
      'Name a group of your approved followers, such as Family, to share an entry with all of them at once. Changing a list changes who reads the entries shared with it.',
    readerListsLoadError: 'Your lists could not be loaded.',
    readerListsEmpty: 'No lists yet.',
    readerListNoMembers: 'No one in it yet',
    readerListEntryCount_one: 'Used by {count} entry',
    readerListEntryCount_other: 'Used by {count} entries',
    readerListNew: 'New list',
    readerListEdit: 'Edit {name}',
    readerListEditTitle: 'Edit {name}',
    readerListDelete: 'Delete {name}',
    readerListDeleteTitle: 'Delete this list?',
    readerListDeleteUnused: 'Delete {name}? No entry is shared with it.',
    readerListDeleteInUse_one:
      'Delete {name}? {count} entry is shared with it: its members will no longer read it, unless you chose them one by one.',
    readerListDeleteInUse_other:
      'Delete {name}? {count} entries are shared with it: its members will no longer read them, unless you chose them one by one.',
    readerListDeleteError: 'The list could not be deleted. Try again.',
    readerListSaveError: 'The list could not be saved. Try again.',
    readerListName: 'Name',
    readerListNamePlaceholder: 'Family',
    readerListNameRequired: 'Give the list a name.',
    readerListMembers: 'Members',
    readerListSave: 'Save list',
    readerListCreate: 'Make list',
  },
  fr: {
    selected: 'Personnes choisies',
    selectedPeople: 'Personnes choisies',
    selectedTooltip: 'Personnes choisies - seuls les abonnés que vous avez choisis peuvent voir',
    shareWithSelected: 'Partager avec des personnes choisies',
    bulkShareWithSelected: 'Partager avec des personnes choisies',
    feedSharedWithYou: 'Partagée avec vous',
    audienceDialogTitle: 'Partager avec des personnes choisies',
    audienceDialogRule:
      'Seuls les abonnés approuvés que vous choisissez lisent cette entrée dans Thoughty. Personne n’est prévenu d’avoir été laissé de côté, et les personnes choisies ne voient jamais qui d’autre vous avez choisi.',
    audienceLists: 'Vos listes',
    audiencePeople: 'Abonnés approuvés',
    audienceNoLists: 'Aucune liste pour l’instant. Vous pouvez en créer une dans Profil, sous Entrées publiques.',
    audienceNoFollowers: 'Aucun abonné approuvé pour l’instant : une entrée ne peut être partagée qu’avec des personnes qui vous suivent.',
    audienceLoadError: 'Les personnes avec qui partager n’ont pas pu être chargées. Réessayez.',
    audienceSave: 'Partager',
    audienceSaving: 'Enregistrement...',
    audienceSaveError: 'Les personnes avec qui cette entrée est partagée n’ont pas pu être enregistrées. Réessayez.',
    audienceMakePrivate: 'Rendre privée',
    readerListMemberCount_one: '{count} personne',
    readerListMemberCount_other: '{count} personnes',
    discussWithSomeoneSelectedRule:
      'Cette entrée est partagée avec des personnes choisies : elle ne peut aller qu’à l’une d’elles que vous suivez et qui vous suit, ou à un groupe dont tous les autres membres en font partie.',
    discussWithSomeoneNoReaders: 'Aucune des personnes avec qui cette entrée est partagée n’est un auteur que vous suivez et qui vous suit.',
    readerLists: 'Listes d’abonnés',
    readerListsDescription:
      'Nommez un groupe de vos abonnés approuvés, comme Famille, pour partager une entrée avec eux tous à la fois. Modifier une liste change qui lit les entrées partagées avec elle.',
    readerListsLoadError: 'Vos listes n’ont pas pu être chargées.',
    readerListsEmpty: 'Aucune liste pour l’instant.',
    readerListNoMembers: 'Personne pour l’instant',
    readerListEntryCount_one: 'Utilisée par {count} entrée',
    readerListEntryCount_other: 'Utilisée par {count} entrées',
    readerListNew: 'Nouvelle liste',
    readerListEdit: 'Modifier {name}',
    readerListEditTitle: 'Modifier {name}',
    readerListDelete: 'Supprimer {name}',
    readerListDeleteTitle: 'Supprimer cette liste ?',
    readerListDeleteUnused: 'Supprimer {name} ? Aucune entrée n’est partagée avec elle.',
    readerListDeleteInUse_one:
      'Supprimer {name} ? {count} entrée est partagée avec elle : ses membres ne la liront plus, sauf ceux que vous avez choisis un par un.',
    readerListDeleteInUse_other:
      'Supprimer {name} ? {count} entrées sont partagées avec elle : ses membres ne les liront plus, sauf ceux que vous avez choisis un par un.',
    readerListDeleteError: 'La liste n’a pas pu être supprimée. Réessayez.',
    readerListSaveError: 'La liste n’a pas pu être enregistrée. Réessayez.',
    readerListName: 'Nom',
    readerListNamePlaceholder: 'Famille',
    readerListNameRequired: 'Donnez un nom à la liste.',
    readerListMembers: 'Membres',
    readerListSave: 'Enregistrer la liste',
    readerListCreate: 'Créer la liste',
  },
  es: {
    selected: 'Personas seleccionadas',
    selectedPeople: 'Personas seleccionadas',
    selectedTooltip: 'Personas seleccionadas: solo pueden verla los seguidores que elegiste',
    shareWithSelected: 'Compartir con personas seleccionadas',
    bulkShareWithSelected: 'Compartir con personas seleccionadas',
    feedSharedWithYou: 'Compartidas contigo',
    audienceDialogTitle: 'Compartir con personas seleccionadas',
    audienceDialogRule:
      'Solo los seguidores aprobados que elijas leen esta entrada en Thoughty. A nadie se le avisa de que quedó fuera, y las personas que elijas nunca ven a quién más elegiste.',
    audienceLists: 'Tus listas',
    audiencePeople: 'Seguidores aprobados',
    audienceNoLists: 'Todavía no hay listas. Puedes crear una en Perfil, en Entradas públicas.',
    audienceNoFollowers:
      'Todavía no hay seguidores aprobados: una entrada solo se puede compartir con personas que te siguen.',
    audienceLoadError: 'No se pudo cargar con quién puedes compartir. Vuelve a intentarlo.',
    audienceSave: 'Compartir',
    audienceSaving: 'Guardando...',
    audienceSaveError: 'No se pudo guardar con quién se comparte esta entrada. Vuelve a intentarlo.',
    audienceMakePrivate: 'Hacer privada',
    readerListMemberCount_one: '{count} persona',
    readerListMemberCount_other: '{count} personas',
    discussWithSomeoneSelectedRule:
      'Esta entrada está compartida con personas seleccionadas: solo puede ir a una de ellas a quien sigues y que te sigue, o a un grupo cuyos demás miembros estén todos entre ellas.',
    discussWithSomeoneNoReaders:
      'Ninguna de las personas con quienes está compartida esta entrada es alguien a quien sigues y que te sigue.',
    readerLists: 'Listas de seguidores',
    readerListsDescription:
      'Ponle nombre a un grupo de tus seguidores aprobados, como Familia, para compartir una entrada con todos a la vez. Cambiar una lista cambia quién lee las entradas compartidas con ella.',
    readerListsLoadError: 'No se pudieron cargar tus listas.',
    readerListsEmpty: 'Todavía no hay listas.',
    readerListNoMembers: 'Todavía no hay nadie',
    readerListEntryCount_one: 'Usada por {count} entrada',
    readerListEntryCount_other: 'Usada por {count} entradas',
    readerListNew: 'Nueva lista',
    readerListEdit: 'Editar {name}',
    readerListEditTitle: 'Editar {name}',
    readerListDelete: 'Eliminar {name}',
    readerListDeleteTitle: '¿Eliminar esta lista?',
    readerListDeleteUnused: '¿Eliminar {name}? Ninguna entrada está compartida con ella.',
    readerListDeleteInUse_one:
      '¿Eliminar {name}? {count} entrada está compartida con ella: sus miembros dejarán de leerla, salvo que los hayas elegido uno por uno.',
    readerListDeleteInUse_other:
      '¿Eliminar {name}? {count} entradas están compartidas con ella: sus miembros dejarán de leerlas, salvo que los hayas elegido uno por uno.',
    readerListDeleteError: 'No se pudo eliminar la lista. Vuelve a intentarlo.',
    readerListSaveError: 'No se pudo guardar la lista. Vuelve a intentarlo.',
    readerListName: 'Nombre',
    readerListNamePlaceholder: 'Familia',
    readerListNameRequired: 'Ponle un nombre a la lista.',
    readerListMembers: 'Miembros',
    readerListSave: 'Guardar la lista',
    readerListCreate: 'Crear la lista',
  },
};
