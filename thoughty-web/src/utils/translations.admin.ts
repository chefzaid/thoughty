import type { Language } from './translations';

/**
 * The Admin area's AI pages (each task's model, AI usage, AI access per writer), the notice a writer gets when an
 * admin turns AI off for them or back on, and what the AI configuration says meanwhile.
 */
export type AdminTranslationKey =
  | 'adminAiModels'
  | 'adminAiUsage'
  | 'adminAiAccess'
  | 'adminAiModelsIntro'
  | 'adminModelsLoadError'
  | 'adminModelSaveError'
  | 'adminAiTaskUses_tag'
  | 'adminAiTaskUses_writing'
  | 'adminAiTaskUses_chat'
  | 'adminAiTaskUses_tone'
  | 'adminAiTaskUses_summary'
  | 'adminAiTaskUses_prompt'
  | 'adminAiTaskUses_book'
  | 'adminAiTaskUses_embedding'
  | 'adminAiTaskUses_transcription'
  | 'adminAiTaskUses_moderation'
  | 'adminModelInEffect'
  | 'adminModelSource_override'
  | 'adminModelSource_environment'
  | 'adminModelSource_default'
  | 'adminModelOverrideBy'
  | 'adminModelOverrideByGone'
  | 'adminModelWithout'
  | 'adminModelWriterChoice'
  | 'adminModelOperatorOnly'
  | 'adminModelLabel'
  | 'adminModelHint'
  | 'adminModelInvalid'
  | 'adminModelSave'
  | 'adminModelClear'
  | 'adminModelSaved'
  | 'adminModelCleared'
  | 'adminUsageIntro'
  | 'adminUsageLoadError'
  | 'adminUsagePeriod'
  | 'adminUsageDays'
  | 'adminUsageSince'
  | 'adminUsageRequests'
  | 'adminUsageTokens'
  | 'adminUsagePromptTokens'
  | 'adminUsageCompletionTokens'
  | 'adminUsageCost'
  | 'adminUsageByModel'
  | 'adminUsageModel'
  | 'adminUsageByKey'
  | 'adminUsageKey'
  | 'adminUsageKey_server'
  | 'adminUsageKey_personal'
  | 'adminUsageTopWriters'
  | 'adminUsageWriter'
  | 'adminUsageWriterId'
  | 'adminUsageAiOff'
  | 'adminUsageManageAccess'
  | 'adminUsageEmpty'
  | 'adminUsageRecorded'
  | 'adminUsageByTask'
  | 'adminUsageTask'
  | 'adminUsageNotRecordedShare_one'
  | 'adminUsageNotRecordedShare_other'
  | 'adminAccessIntro'
  | 'adminAccessLoadError'
  | 'adminAccessLookupError'
  | 'adminAccessSaveError'
  | 'adminAccessFindHeading'
  | 'adminAccessFindLabel'
  | 'adminAccessFind'
  | 'adminAccessFindRequired'
  | 'adminAccessWriterId'
  | 'adminAccessOn'
  | 'adminAccessOffSince'
  | 'adminAccessDisabledHeading'
  | 'adminAccessDisabledEmpty'
  | 'adminAccessNoteBy'
  | 'adminAccessNoteByGone'
  | 'adminAccessTurnOff'
  | 'adminAccessTurnOn'
  | 'adminAccessNoteLabel'
  | 'adminAccessNoteHint'
  | 'adminAccessNoteRequired'
  | 'adminAccessTurnedOff'
  | 'adminAccessTurnedOn'
  | 'notificationAiAccessOff'
  | 'notificationAiAccessOn'
  | 'notificationAiAccessHelp'
  | 'aiAccessDisabledStatus'
  | 'aiAccessDisabledNotice';

export const adminTranslations: Record<Language, Record<AdminTranslationKey, string>> = {
  en: {
    adminAiModels: 'AI models',
    adminAiUsage: 'AI usage',
    adminAiAccess: 'AI access',
    adminAiModelsIntro: 'The model each AI task runs with for writers who chose none of their own. A change reaches every server within {seconds} seconds and is logged with your name.',
    adminModelsLoadError: 'The AI tasks could not be loaded.',
    adminModelSaveError: 'The model could not be saved.',
    adminAiTaskUses_tag: 'Tag suggestions, auto-tagging on save and re-tagging the journal.',
    adminAiTaskUses_writing: 'Fixing and rephrasing an entry.',
    adminAiTaskUses_chat: 'The chat about an entry and about several entries.',
    adminAiTaskUses_tone: 'Tone and mood, the personality reading, duplicates and the year’s moods.',
    adminAiTaskUses_summary: 'Entry summaries and the weekly reflection.',
    adminAiTaskUses_prompt: 'Get Inspired and memoir follow-up questions.',
    adminAiTaskUses_book: 'Weaving and framing book chapters.',
    adminAiTaskUses_embedding: 'Search by meaning. Needs an embedding model.',
    adminAiTaskUses_transcription: 'Transcribing audio notes. Needs a speech model.',
    adminAiTaskUses_moderation: 'The AI pre-check of reported entries.',
    adminModelInEffect: 'In effect',
    adminModelSource_override: 'Admin override',
    adminModelSource_environment: 'From {variable}',
    adminModelSource_default: 'Built-in default',
    adminModelOverrideBy: 'Set by {admin} on {date}.',
    adminModelOverrideByGone: 'Set on {date}.',
    adminModelWithout: 'Without the override: {model}',
    adminModelWriterChoice: 'A writer’s own model for this task, chosen in their AI Configuration, comes first.',
    adminModelOperatorOnly: 'Writers cannot choose their own model for this task.',
    adminModelLabel: 'Model id for {task}',
    adminModelHint: 'An OpenRouter model id, such as openai/gpt-4o-mini. Only its form is checked: make sure OpenRouter offers it.',
    adminModelInvalid: 'Enter an OpenRouter model id: a provider, a slash and a model, such as openai/gpt-4o-mini.',
    adminModelSave: 'Save',
    adminModelClear: 'Clear override',
    adminModelSaved: '{task} now uses {model}.',
    adminModelCleared: '{task} is back on {model}.',
    adminUsageIntro: 'AI calls the provider answered, with their tokens and cost, from the usage Thoughty records. Writers are named by username and id only, never by anything they wrote.',
    adminUsageLoadError: 'The AI usage could not be loaded.',
    adminUsagePeriod: 'Period',
    adminUsageDays: 'Last {days} days',
    adminUsageSince: 'Since {date}',
    adminUsageRequests: 'AI calls',
    adminUsageTokens: 'Tokens',
    adminUsagePromptTokens: 'Prompt tokens',
    adminUsageCompletionTokens: 'Answer tokens',
    adminUsageCost: 'Cost',
    adminUsageByModel: 'By model',
    adminUsageModel: 'Model',
    adminUsageByKey: 'By key',
    adminUsageKey: 'Key',
    adminUsageKey_server: 'Server key',
    adminUsageKey_personal: 'Writers’ own keys',
    adminUsageTopWriters: 'Top writers by tokens',
    adminUsageWriter: 'Writer',
    adminUsageWriterId: 'Id',
    adminUsageAiOff: 'AI off',
    adminUsageManageAccess: 'AI access for {username}',
    adminUsageEmpty: 'No AI usage in this period.',
    adminUsageRecorded: 'Each AI call is recorded with its task, its model, the key used, its tokens and the cost the provider reported (0 when it reported none). The report pre-check runs on the server key for no writer, so it counts in every table but the writers’.',
    adminUsageByTask: 'By task',
    adminUsageTask: 'Task',
    adminUsageNotRecordedShare_one: '{count} of these calls was made before Thoughty recorded the task of each call: it shows as “Not recorded”.',
    adminUsageNotRecordedShare_other: '{count} of these calls were made before Thoughty recorded the task of each call: they show as “Not recorded”.',
    adminAccessIntro: 'Turn AI features off for one writer, for example after abuse, and back on. Their AI requests are refused at once on every server, their entries save without AI tags, and they are told in their notifications, never by whom or why.',
    adminAccessLoadError: 'The writers with AI off could not be loaded.',
    adminAccessLookupError: 'The writer could not be looked up.',
    adminAccessSaveError: 'AI access could not be changed.',
    adminAccessFindHeading: 'Find a writer',
    adminAccessFindLabel: 'Username or id',
    adminAccessFind: 'Find',
    adminAccessFindRequired: 'Enter a username or an id.',
    adminAccessWriterId: 'Id {id}',
    adminAccessOn: 'AI on',
    adminAccessOffSince: 'AI off since {date}',
    adminAccessDisabledHeading: 'Writers with AI off',
    adminAccessDisabledEmpty: 'No writer has AI turned off.',
    adminAccessNoteBy: '{admin}: “{note}”',
    adminAccessNoteByGone: '“{note}”',
    adminAccessTurnOff: 'Turn AI off',
    adminAccessTurnOn: 'Turn AI back on',
    adminAccessNoteLabel: 'Why (required)',
    adminAccessNoteHint: 'Kept in the admin log, for admins alone. {username} is told that AI is off or back on, not why.',
    adminAccessNoteRequired: 'Write a note that says why.',
    adminAccessTurnedOff: 'AI is off for {username}.',
    adminAccessTurnedOn: 'AI is back on for {username}.',
    notificationAiAccessOff: 'An admin turned AI features off for your account. Everything else works as usual.',
    notificationAiAccessOn: 'AI features are back on for your account.',
    notificationAiAccessHelp: 'What this means',
    aiAccessDisabledStatus: 'AI turned off for your account',
    aiAccessDisabledNotice: 'An admin turned AI features off for your account: AI requests are refused, whichever key is set. Your journal and your AI settings are kept. To ask why, use the Contact page.',
  },
  fr: {
    adminAiModels: 'Modèles d’IA',
    adminAiUsage: 'Utilisation de l’IA',
    adminAiAccess: 'Accès à l’IA',
    adminAiModelsIntro: 'Le modèle de chaque tâche d’IA pour les auteurs qui n’en ont choisi aucun. Un changement atteint chaque serveur en {seconds} secondes et est consigné avec votre nom.',
    adminModelsLoadError: 'Les tâches d’IA n’ont pas pu être chargées.',
    adminModelSaveError: 'Le modèle n’a pas pu être enregistré.',
    adminAiTaskUses_tag: 'Suggestions de tags, tags automatiques à l’enregistrement et nouveaux tags pour tout le journal.',
    adminAiTaskUses_writing: 'Corriger et reformuler une entrée.',
    adminAiTaskUses_chat: 'La discussion sur une entrée et sur plusieurs entrées.',
    adminAiTaskUses_tone: 'Ton et humeur, la lecture de la personnalité, les doublons et les humeurs de l’année.',
    adminAiTaskUses_summary: 'Les résumés d’entrées et le bilan de la semaine.',
    adminAiTaskUses_prompt: 'Inspiration et questions de relance des mémoires.',
    adminAiTaskUses_book: 'Tisser et présenter les chapitres des livres.',
    adminAiTaskUses_embedding: 'La recherche par le sens. Demande un modèle d’embeddings.',
    adminAiTaskUses_transcription: 'Transcrire les notes audio. Demande un modèle de parole.',
    adminAiTaskUses_moderation: 'Le pré-examen par l’IA des entrées signalées.',
    adminModelInEffect: 'En vigueur',
    adminModelSource_override: 'Choix d’un administrateur',
    adminModelSource_environment: 'Depuis {variable}',
    adminModelSource_default: 'Modèle par défaut',
    adminModelOverrideBy: 'Choisi par {admin} le {date}.',
    adminModelOverrideByGone: 'Choisi le {date}.',
    adminModelWithout: 'Sans ce choix : {model}',
    adminModelWriterChoice: 'Le modèle qu’un auteur a choisi pour cette tâche dans sa configuration IA passe avant.',
    adminModelOperatorOnly: 'Les auteurs ne peuvent pas choisir leur propre modèle pour cette tâche.',
    adminModelLabel: 'Identifiant du modèle pour {task}',
    adminModelHint: 'Un identifiant de modèle OpenRouter, comme openai/gpt-4o-mini. Seule sa forme est vérifiée : assurez-vous qu’OpenRouter le propose.',
    adminModelInvalid: 'Saisissez un identifiant de modèle OpenRouter : un fournisseur, une barre oblique et un modèle, comme openai/gpt-4o-mini.',
    adminModelSave: 'Enregistrer',
    adminModelClear: 'Effacer le choix',
    adminModelSaved: '{task} utilise désormais {model}.',
    adminModelCleared: '{task} revient à {model}.',
    adminUsageIntro: 'Les appels à l’IA auxquels le fournisseur a répondu, avec leurs jetons et leur coût, d’après l’utilisation que Thoughty enregistre. Les auteurs sont désignés par leur nom d’utilisateur et leur identifiant seulement, jamais par ce qu’ils ont écrit.',
    adminUsageLoadError: 'L’utilisation de l’IA n’a pas pu être chargée.',
    adminUsagePeriod: 'Période',
    adminUsageDays: '{days} derniers jours',
    adminUsageSince: 'Depuis le {date}',
    adminUsageRequests: 'Appels à l’IA',
    adminUsageTokens: 'Jetons',
    adminUsagePromptTokens: 'Jetons de requête',
    adminUsageCompletionTokens: 'Jetons de réponse',
    adminUsageCost: 'Coût',
    adminUsageByModel: 'Par modèle',
    adminUsageModel: 'Modèle',
    adminUsageByKey: 'Par clé',
    adminUsageKey: 'Clé',
    adminUsageKey_server: 'Clé du serveur',
    adminUsageKey_personal: 'Clés des auteurs',
    adminUsageTopWriters: 'Auteurs qui utilisent le plus de jetons',
    adminUsageWriter: 'Auteur',
    adminUsageWriterId: 'Identifiant',
    adminUsageAiOff: 'IA désactivée',
    adminUsageManageAccess: 'Accès à l’IA pour {username}',
    adminUsageEmpty: 'Aucune utilisation de l’IA sur cette période.',
    adminUsageRecorded: 'Chaque appel à l’IA est enregistré avec sa tâche, son modèle, la clé utilisée, ses jetons et le coût indiqué par le fournisseur (0 s’il n’en a indiqué aucun). Le pré-examen des signalements utilise la clé du serveur pour aucun auteur : il compte dans chaque tableau sauf celui des auteurs.',
    adminUsageByTask: 'Par tâche',
    adminUsageTask: 'Tâche',
    adminUsageNotRecordedShare_one: '{count} de ces appels date d’avant l’enregistrement de la tâche de chaque appel : il apparaît comme « Non enregistrée ».',
    adminUsageNotRecordedShare_other: '{count} de ces appels datent d’avant l’enregistrement de la tâche de chaque appel : ils apparaissent comme « Non enregistrée ».',
    adminAccessIntro: 'Désactivez les fonctions d’IA pour un auteur, par exemple après un abus, puis réactivez-les. Ses demandes à l’IA sont refusées aussitôt sur chaque serveur, ses entrées s’enregistrent sans tags de l’IA, et il en est prévenu dans ses notifications, jamais par qui ni pourquoi.',
    adminAccessLoadError: 'Les auteurs dont l’IA est désactivée n’ont pas pu être chargés.',
    adminAccessLookupError: 'L’auteur n’a pas pu être recherché.',
    adminAccessSaveError: 'L’accès à l’IA n’a pas pu être modifié.',
    adminAccessFindHeading: 'Trouver un auteur',
    adminAccessFindLabel: 'Nom d’utilisateur ou identifiant',
    adminAccessFind: 'Rechercher',
    adminAccessFindRequired: 'Saisissez un nom d’utilisateur ou un identifiant.',
    adminAccessWriterId: 'Identifiant {id}',
    adminAccessOn: 'IA activée',
    adminAccessOffSince: 'IA désactivée depuis le {date}',
    adminAccessDisabledHeading: 'Auteurs dont l’IA est désactivée',
    adminAccessDisabledEmpty: 'Aucun auteur n’a l’IA désactivée.',
    adminAccessNoteBy: '{admin} : « {note} »',
    adminAccessNoteByGone: '« {note} »',
    adminAccessTurnOff: 'Désactiver l’IA',
    adminAccessTurnOn: 'Réactiver l’IA',
    adminAccessNoteLabel: 'Pourquoi (obligatoire)',
    adminAccessNoteHint: 'Conservée dans le journal d’administration, pour les administrateurs seuls. {username} apprend que l’IA est désactivée ou réactivée, pas pourquoi.',
    adminAccessNoteRequired: 'Écrivez une note qui dit pourquoi.',
    adminAccessTurnedOff: 'L’IA est désactivée pour {username}.',
    adminAccessTurnedOn: 'L’IA est réactivée pour {username}.',
    notificationAiAccessOff: 'Un administrateur a désactivé les fonctions d’IA pour votre compte. Tout le reste fonctionne comme d’habitude.',
    notificationAiAccessOn: 'Les fonctions d’IA sont réactivées pour votre compte.',
    notificationAiAccessHelp: 'Ce que cela signifie',
    aiAccessDisabledStatus: 'IA désactivée pour votre compte',
    aiAccessDisabledNotice: 'Un administrateur a désactivé les fonctions d’IA pour votre compte : les demandes à l’IA sont refusées, quelle que soit la clé. Votre journal et vos réglages d’IA sont conservés. Pour savoir pourquoi, passez par la page Contact.',
  },
  es: {
    adminAiModels: 'Modelos de IA',
    adminAiUsage: 'Uso de la IA',
    adminAiAccess: 'Acceso a la IA',
    adminAiModelsIntro:
      'El modelo con el que se ejecuta cada tarea de IA para quienes no eligieron uno propio. Un cambio llega a todos los servidores en {seconds} segundos y queda registrado con tu nombre.',
    adminModelsLoadError: 'No se pudieron cargar las tareas de IA.',
    adminModelSaveError: 'No se pudo guardar el modelo.',
    adminAiTaskUses_tag: 'Sugerencias de etiquetas, etiquetado automático al guardar y reetiquetado del diario.',
    adminAiTaskUses_writing: 'Corregir y reformular una entrada.',
    adminAiTaskUses_chat: 'El chat sobre una entrada y sobre varias entradas.',
    adminAiTaskUses_tone:
      'Tono y estado de ánimo, la lectura de personalidad, los duplicados y los estados de ánimo del año.',
    adminAiTaskUses_summary: 'Resúmenes de entradas y la reflexión semanal.',
    adminAiTaskUses_prompt: 'Inspírate y las preguntas de seguimiento de las memorias.',
    adminAiTaskUses_book: 'Tejer y enmarcar los capítulos de los libros.',
    adminAiTaskUses_embedding: 'Búsqueda por significado. Necesita un modelo de embeddings.',
    adminAiTaskUses_transcription: 'Transcribir notas de audio. Necesita un modelo de voz.',
    adminAiTaskUses_moderation: 'La revisión previa con IA de las entradas reportadas.',
    adminModelInEffect: 'En vigor',
    adminModelSource_override: 'Cambio del administrador',
    adminModelSource_environment: 'Desde {variable}',
    adminModelSource_default: 'Valor predeterminado integrado',
    adminModelOverrideBy: 'Establecido por {admin} el {date}.',
    adminModelOverrideByGone: 'Establecido el {date}.',
    adminModelWithout: 'Sin el cambio: {model}',
    adminModelWriterChoice:
      'El modelo propio de un escritor para esta tarea, elegido en su Configuración de la IA, va primero.',
    adminModelOperatorOnly: 'Los escritores no pueden elegir su propio modelo para esta tarea.',
    adminModelLabel: 'ID del modelo para {task}',
    adminModelHint:
      'Un ID de modelo de OpenRouter, como openai/gpt-4o-mini. Solo se comprueba su forma: asegúrate de que OpenRouter lo ofrece.',
    adminModelInvalid:
      'Escribe un ID de modelo de OpenRouter: un proveedor, una barra y un modelo, como openai/gpt-4o-mini.',
    adminModelSave: 'Guardar',
    adminModelClear: 'Quitar el cambio',
    adminModelSaved: '{task} ahora usa {model}.',
    adminModelCleared: '{task} vuelve a usar {model}.',
    adminUsageIntro:
      'Las llamadas de IA que respondió el proveedor, con sus tokens y su costo, según el uso que registra Thoughty. Los escritores aparecen solo por su nombre de usuario y su ID, nunca por nada de lo que escribieron.',
    adminUsageLoadError: 'No se pudo cargar el uso de la IA.',
    adminUsagePeriod: 'Periodo',
    adminUsageDays: 'Últimos {days} días',
    adminUsageSince: 'Desde el {date}',
    adminUsageRequests: 'Llamadas de IA',
    adminUsageTokens: 'Tokens',
    adminUsagePromptTokens: 'Tokens de entrada',
    adminUsageCompletionTokens: 'Tokens de respuesta',
    adminUsageCost: 'Costo',
    adminUsageByModel: 'Por modelo',
    adminUsageModel: 'Modelo',
    adminUsageByKey: 'Por clave',
    adminUsageKey: 'Clave',
    adminUsageKey_server: 'Clave del servidor',
    adminUsageKey_personal: 'Claves propias de los escritores',
    adminUsageTopWriters: 'Escritores con más tokens',
    adminUsageWriter: 'Escritor',
    adminUsageWriterId: 'ID',
    adminUsageAiOff: 'IA desactivada',
    adminUsageManageAccess: 'Acceso a la IA de {username}',
    adminUsageEmpty: 'No hubo uso de la IA en este periodo.',
    adminUsageRecorded:
      'Cada llamada de IA se registra con su tarea, su modelo, la clave usada, sus tokens y el costo que informó el proveedor (0 cuando no informó ninguno). La revisión previa de reportes se ejecuta con la clave del servidor sin ningún escritor, así que cuenta en todas las tablas salvo la de los escritores.',
    adminUsageByTask: 'Por tarea',
    adminUsageTask: 'Tarea',
    adminUsageNotRecordedShare_one:
      '{count} de estas llamadas se hizo antes de que Thoughty registrara la tarea de cada llamada: aparece como «Sin registrar».',
    adminUsageNotRecordedShare_other:
      '{count} de estas llamadas se hicieron antes de que Thoughty registrara la tarea de cada llamada: aparecen como «Sin registrar».',
    adminAccessIntro:
      'Desactiva las funciones de IA para un escritor, por ejemplo tras un abuso, y vuelve a activarlas. Sus solicitudes de IA se rechazan de inmediato en todos los servidores, sus entradas se guardan sin etiquetas de IA, y se le informa en sus notificaciones, nunca de quién lo hizo ni por qué.',
    adminAccessLoadError: 'No se pudieron cargar los escritores con la IA desactivada.',
    adminAccessLookupError: 'No se pudo buscar al escritor.',
    adminAccessSaveError: 'No se pudo cambiar el acceso a la IA.',
    adminAccessFindHeading: 'Buscar a un escritor',
    adminAccessFindLabel: 'Nombre de usuario o ID',
    adminAccessFind: 'Buscar',
    adminAccessFindRequired: 'Escribe un nombre de usuario o un ID.',
    adminAccessWriterId: 'ID {id}',
    adminAccessOn: 'IA activada',
    adminAccessOffSince: 'IA desactivada desde el {date}',
    adminAccessDisabledHeading: 'Escritores con la IA desactivada',
    adminAccessDisabledEmpty: 'Ningún escritor tiene la IA desactivada.',
    adminAccessNoteBy: '{admin}: «{note}»',
    adminAccessNoteByGone: '«{note}»',
    adminAccessTurnOff: 'Desactivar la IA',
    adminAccessTurnOn: 'Volver a activar la IA',
    adminAccessNoteLabel: 'Motivo (obligatorio)',
    adminAccessNoteHint:
      'Se guarda en el registro de administración, solo para los administradores. A {username} se le informa de que la IA está desactivada o activada de nuevo, no del motivo.',
    adminAccessNoteRequired: 'Escribe una nota que explique el motivo.',
    adminAccessTurnedOff: 'La IA está desactivada para {username}.',
    adminAccessTurnedOn: 'La IA vuelve a estar activada para {username}.',
    notificationAiAccessOff:
      'Un administrador desactivó las funciones de IA de tu cuenta. Todo lo demás funciona como siempre.',
    notificationAiAccessOn: 'Las funciones de IA vuelven a estar activadas en tu cuenta.',
    notificationAiAccessHelp: 'Qué significa esto',
    aiAccessDisabledStatus: 'IA desactivada para tu cuenta',
    aiAccessDisabledNotice:
      'Un administrador desactivó las funciones de IA de tu cuenta: las solicitudes de IA se rechazan, sea cual sea la clave configurada. Tu diario y tu configuración de IA se conservan. Para preguntar el motivo, usa la página de Contacto.',
  },
};
