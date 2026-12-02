import type { Language } from './translations';

/** Group conversations on the Messages page, their notifications in the bell, and sharing an entry in one. */
export type GroupConversationTranslationKey =
  | 'groupNew'
  | 'groupCreateTitle'
  | 'groupCreateHint'
  | 'groupCreateMembers'
  | 'groupCreateName'
  | 'groupCreateNameHint'
  | 'groupCreateMessage'
  | 'groupCreateSubmit'
  | 'groupCreating'
  | 'groupCreateChooseMore'
  | 'groupCreateTooMany'
  | 'groupCreateWriteMessage'
  | 'groupCreateError'
  | 'groupJustYou'
  | 'groupThreadLabel'
  | 'groupThreadEmpty'
  | 'groupMembersTitle'
  | 'groupMemberYou'
  | 'groupCreatorMark'
  | 'groupCreatorLeft'
  | 'groupRename'
  | 'groupRenameLabel'
  | 'groupRenameHint'
  | 'groupRenameSave'
  | 'groupRenameError'
  | 'groupAddMember'
  | 'groupAddMemberLabel'
  | 'groupAddMemberSubmit'
  | 'groupAddMemberNone'
  | 'groupAddMemberError'
  | 'groupFull'
  | 'groupLeave'
  | 'groupLeaveTitle'
  | 'groupLeaveConfirm'
  | 'groupLeaveConfirmCreator'
  | 'groupLeaveError'
  | 'groupMessageFrom'
  | 'groupMessageDeleteConfirm'
  | 'groupConversationDeleteConfirm'
  | 'notificationGroupMessage_one'
  | 'notificationGroupMessage_other'
  | 'notificationGroupMessageQuiet'
  | 'notificationGroupUnnamed'
  | 'discussWithSomeoneGroups';

export const groupConversationTranslations: Record<Language, Record<GroupConversationTranslationKey, string>> = {
  en: {
    groupNew: 'New group',
    groupCreateTitle: 'New group',
    groupCreateHint:
      'Choose at least 2 writers who follow you back, up to {limit} writers in all with you. They need not follow each other, and only you can add members later.',
    groupCreateMembers: 'Members',
    groupCreateName: 'Name (optional)',
    groupCreateNameHint: 'Without a name, the group shows its members’ names.',
    groupCreateMessage: 'First message',
    groupCreateSubmit: 'Create the group',
    groupCreating: 'Creating…',
    groupCreateChooseMore: 'Choose at least 2 writers.',
    groupCreateTooMany: 'A group holds {limit} writers at most, you included.',
    groupCreateWriteMessage: 'Write the first message.',
    groupCreateError: 'This group could not be created. Try again.',
    groupJustYou: 'Only you',
    groupThreadLabel: 'Group {name}',
    groupThreadEmpty: 'No messages for you yet. The messages sent from now on show here.',
    groupMembersTitle: 'Members',
    groupMemberYou: 'You',
    groupCreatorMark: 'made the group',
    groupCreatorLeft: 'The writer who made this group has left it, so no one can add members or rename it.',
    groupRename: 'Rename',
    groupRenameLabel: 'Group name',
    groupRenameHint: 'Leave it empty to show the members’ names.',
    groupRenameSave: 'Save the name',
    groupRenameError: 'The group could not be renamed. Try again.',
    groupAddMember: 'Add a member',
    groupAddMemberLabel: 'Writer to add',
    groupAddMemberSubmit: 'Add',
    groupAddMemberNone: 'Everyone you follow who follows you back is already in this group.',
    groupAddMemberError: 'This writer could not be added. Try again.',
    groupFull: 'This group has {limit} writers, as many as it can hold.',
    groupLeave: 'Leave group',
    groupLeaveTitle: 'Leave this group?',
    groupLeaveConfirm:
      'It leaves your Messages and you get none of its messages any more. The messages you wrote stay with the other members, under your name.',
    groupLeaveConfirmCreator:
      'It leaves your Messages and you get none of its messages any more. The messages you wrote stay with the other members, under your name. You made it: once you leave, no one can add members or rename it.',
    groupLeaveError: 'You could not leave this group. Try again.',
    groupMessageFrom: '{username}: {text}',
    groupMessageDeleteConfirm: 'It leaves your conversation only: the other members still have it.',
    groupConversationDeleteConfirm:
      'Its messages leave your Messages only: the other members still have them. When someone writes again, the group comes back with the new messages only. To stop getting its messages, leave the group.',
    notificationGroupMessage_one: '{username} wrote in {group}',
    notificationGroupMessage_other: '{count} new messages in {group}, the newest from {username}',
    notificationGroupMessageQuiet: 'New messages in {group}',
    notificationGroupUnnamed: 'a group',
    discussWithSomeoneGroups: 'Or in a group',
  },
  fr: {
    groupNew: 'Nouveau groupe',
    groupCreateTitle: 'Nouveau groupe',
    groupCreateHint:
      'Choisissez au moins 2 auteurs qui vous suivent aussi, jusqu’à {limit} auteurs en tout avec vous. Ils n’ont pas besoin de se suivre entre eux, et vous serez la seule personne à pouvoir ajouter des membres ensuite.',
    groupCreateMembers: 'Membres',
    groupCreateName: 'Nom (facultatif)',
    groupCreateNameHint: 'Sans nom, le groupe affiche les noms de ses membres.',
    groupCreateMessage: 'Premier message',
    groupCreateSubmit: 'Créer le groupe',
    groupCreating: 'Création…',
    groupCreateChooseMore: 'Choisissez au moins 2 auteurs.',
    groupCreateTooMany: 'Un groupe compte {limit} auteurs au plus, vous compris.',
    groupCreateWriteMessage: 'Écrivez le premier message.',
    groupCreateError: 'Ce groupe n’a pas pu être créé. Réessayez.',
    groupJustYou: 'Personne d’autre que vous',
    groupThreadLabel: 'Groupe {name}',
    groupThreadEmpty: 'Aucun message pour vous pour l’instant. Les messages envoyés à partir de maintenant s’afficheront ici.',
    groupMembersTitle: 'Membres',
    groupMemberYou: 'Vous',
    groupCreatorMark: 'a créé le groupe',
    groupCreatorLeft: 'L’auteur qui a créé ce groupe l’a quitté : personne ne peut plus ajouter de membres ni le renommer.',
    groupRename: 'Renommer',
    groupRenameLabel: 'Nom du groupe',
    groupRenameHint: 'Laissez-le vide pour afficher les noms des membres.',
    groupRenameSave: 'Enregistrer le nom',
    groupRenameError: 'Le groupe n’a pas pu être renommé. Réessayez.',
    groupAddMember: 'Ajouter un membre',
    groupAddMemberLabel: 'Auteur à ajouter',
    groupAddMemberSubmit: 'Ajouter',
    groupAddMemberNone: 'Tous les auteurs que vous suivez et qui vous suivent aussi sont déjà dans ce groupe.',
    groupAddMemberError: 'Cet auteur n’a pas pu être ajouté. Réessayez.',
    groupFull: 'Ce groupe compte {limit} auteurs, autant qu’il peut en accueillir.',
    groupLeave: 'Quitter le groupe',
    groupLeaveTitle: 'Quitter ce groupe ?',
    groupLeaveConfirm:
      'Il disparaît de vos Messages et vous ne recevez plus ses messages. Les messages que vous avez écrits restent chez les autres membres, sous votre nom.',
    groupLeaveConfirmCreator:
      'Il disparaît de vos Messages et vous ne recevez plus ses messages. Les messages que vous avez écrits restent chez les autres membres, sous votre nom. Vous l’avez créé : après votre départ, personne ne pourra plus ajouter de membres ni le renommer.',
    groupLeaveError: 'Vous n’avez pas pu quitter ce groupe. Réessayez.',
    groupMessageFrom: '{username} : {text}',
    groupMessageDeleteConfirm: 'Il disparaît de votre conversation seulement : les autres membres le gardent.',
    groupConversationDeleteConfirm:
      'Ses messages disparaissent de vos Messages seulement : les autres membres les gardent. Quand quelqu’un écrit à nouveau, le groupe revient avec les nouveaux messages seulement. Pour ne plus recevoir ses messages, quittez le groupe.',
    notificationGroupMessage_one: '{username} a écrit dans {group}',
    notificationGroupMessage_other: '{count} nouveaux messages dans {group}, le dernier de {username}',
    notificationGroupMessageQuiet: 'Nouveaux messages dans {group}',
    notificationGroupUnnamed: 'un groupe',
    discussWithSomeoneGroups: 'Ou dans un groupe',
  },
  es: {
    groupNew: 'Nuevo grupo',
    groupCreateTitle: 'Nuevo grupo',
    groupCreateHint:
      'Elige al menos 2 personas a quienes sigues y que te siguen, hasta {limit} en total contigo. No hace falta que se sigan entre sí, y solo tú podrás añadir miembros más adelante.',
    groupCreateMembers: 'Miembros',
    groupCreateName: 'Nombre (opcional)',
    groupCreateNameHint: 'Sin nombre, el grupo muestra los nombres de sus miembros.',
    groupCreateMessage: 'Primer mensaje',
    groupCreateSubmit: 'Crear el grupo',
    groupCreating: 'Creando…',
    groupCreateChooseMore: 'Elige al menos 2 personas.',
    groupCreateTooMany: 'Un grupo tiene como máximo {limit} personas, tú incluido.',
    groupCreateWriteMessage: 'Escribe el primer mensaje.',
    groupCreateError: 'No se pudo crear este grupo. Vuelve a intentarlo.',
    groupJustYou: 'Solo tú',
    groupThreadLabel: 'Grupo {name}',
    groupThreadEmpty: 'Todavía no hay mensajes para ti. Los mensajes que se envíen a partir de ahora aparecerán aquí.',
    groupMembersTitle: 'Miembros',
    groupMemberYou: 'Tú',
    groupCreatorMark: 'creó el grupo',
    groupCreatorLeft:
      'La persona que creó este grupo lo dejó, así que nadie puede añadir miembros ni cambiarle el nombre.',
    groupRename: 'Cambiar el nombre',
    groupRenameLabel: 'Nombre del grupo',
    groupRenameHint: 'Déjalo vacío para mostrar los nombres de los miembros.',
    groupRenameSave: 'Guardar el nombre',
    groupRenameError: 'No se pudo cambiar el nombre del grupo. Vuelve a intentarlo.',
    groupAddMember: 'Añadir un miembro',
    groupAddMemberLabel: 'Persona que añadir',
    groupAddMemberSubmit: 'Añadir',
    groupAddMemberNone: 'Todas las personas a quienes sigues y que te siguen ya están en este grupo.',
    groupAddMemberError: 'No se pudo añadir a esta persona. Vuelve a intentarlo.',
    groupFull: 'Este grupo tiene {limit} personas, todas las que admite.',
    groupLeave: 'Dejar el grupo',
    groupLeaveTitle: '¿Dejar este grupo?',
    groupLeaveConfirm:
      'Sale de tus Mensajes y ya no recibes ninguno de sus mensajes. Los mensajes que escribiste se quedan con los demás miembros, con tu nombre.',
    groupLeaveConfirmCreator:
      'Sale de tus Mensajes y ya no recibes ninguno de sus mensajes. Los mensajes que escribiste se quedan con los demás miembros, con tu nombre. Tú lo creaste: cuando te vayas, nadie podrá añadir miembros ni cambiarle el nombre.',
    groupLeaveError: 'No pudiste dejar este grupo. Vuelve a intentarlo.',
    groupMessageFrom: '{username}: {text}',
    groupMessageDeleteConfirm: 'Solo sale de tu conversación: los demás miembros lo siguen teniendo.',
    groupConversationDeleteConfirm:
      'Sus mensajes solo salen de tus Mensajes: los demás miembros los siguen teniendo. Cuando alguien vuelva a escribir, el grupo vuelve solo con los mensajes nuevos. Para dejar de recibir sus mensajes, deja el grupo.',
    notificationGroupMessage_one: '{username} escribió en {group}',
    notificationGroupMessage_other: '{count} mensajes nuevos en {group}, el más reciente de {username}',
    notificationGroupMessageQuiet: 'Mensajes nuevos en {group}',
    notificationGroupUnnamed: 'un grupo',
    discussWithSomeoneGroups: 'O en un grupo',
  },
};
