import type { Language } from './translations';

/** AI settings: the OpenRouter key, usage dashboard and model choices, and the AI tasks' names (shared with Admin). */
export type AiSettingsTranslationKey =
  | "aiConfiguration"
  | "openRouterApiKey"
  | "personalKeyActive"
  | "serverKeyActive"
  | "aiUnavailable"
  | "openRouterKeyPlaceholder"
  | "saveApiKey"
  | "replaceApiKey"
  | "removeApiKey"
  | "showApiKey"
  | "hideApiKey"
  | "apiKeySaved"
  | "apiKeyRemoved"
  | "apiKeySaveError"
  | "apiKeyRemoveError"
  | "createOpenRouterKey"
  | "usageDashboard"
  | "refreshUsage"
  | "thoughtyUsagePeriod"
  | "totalTokens"
  | "promptTokens"
  | "completionTokens"
  | "reasoningTokens"
  | "requests"
  | "thoughtyCost"
  | "openRouterKeyUsage"
  | "allTimeCost"
  | "monthlyCost"
  | "dailyCost"
  | "remainingLimit"
  | "unlimited"
  | "usageUnavailable"
  | "openRouterModel"
  | "openRouterTaskModels"
  | "openRouterTaskModelsDescription"
  | "openRouterTagModel"
  | "openRouterWritingModel"
  | "openRouterChatModel"
  | "openRouterToneModel"
  | "openRouterSummaryModel"
  | "openRouterPromptModel"
  | "openRouterBookModel"
  | "inheritDefaultModel"
  | "searchModels"
  | "noModelsFound"
  | "loadingModels"
  | "autoTagMaxTags"
  | "aiTask_tag"
  | "aiTask_writing"
  | "aiTask_chat"
  | "aiTask_tone"
  | "aiTask_summary"
  | "aiTask_prompt"
  | "aiTask_book"
  | "aiTask_embedding"
  | "aiTask_transcription"
  | "aiTask_moderation"
  | "aiTaskNotRecorded"
  | "usageByTask"
  | "usageTask"
  | "usageByTaskNotRecorded";

export const aiSettingsTranslations: Record<Language, Record<AiSettingsTranslationKey, string>> = {
  en: {
    aiConfiguration: "AI Configuration",
    openRouterApiKey: "OpenRouter API key",
    personalKeyActive: "Personal key active",
    serverKeyActive: "Using the server key",
    aiUnavailable: "No API key available",
    openRouterKeyPlaceholder: "sk-or-v1-...",
    saveApiKey: "Save key",
    replaceApiKey: "Replace key",
    removeApiKey: "Remove key",
    showApiKey: "Show API key",
    hideApiKey: "Hide API key",
    apiKeySaved: "API key saved",
    apiKeyRemoved: "API key removed",
    apiKeySaveError: "Could not save API key",
    apiKeyRemoveError: "Could not remove API key",
    createOpenRouterKey: "OpenRouter keys",
    usageDashboard: "Usage dashboard",
    refreshUsage: "Refresh usage",
    thoughtyUsagePeriod: "Thoughty activity over the last {days} days",
    totalTokens: "Total tokens",
    promptTokens: "Prompt tokens",
    completionTokens: "Completion tokens",
    reasoningTokens: "Reasoning tokens",
    requests: "Requests",
    thoughtyCost: "Thoughty cost",
    openRouterKeyUsage: "OpenRouter key usage",
    allTimeCost: "All-time spend",
    monthlyCost: "This month",
    dailyCost: "Today",
    remainingLimit: "Limit remaining",
    unlimited: "Unlimited",
    usageUnavailable: "Usage is temporarily unavailable",
    openRouterModel: "Model",
    openRouterTaskModels: "Task-specific models",
    openRouterTaskModelsDescription:
      "Optional overrides for AI tasks. Leave blank to use the default model above.",
    openRouterTagModel: "Tags",
    openRouterWritingModel: "Writing fixes",
    openRouterChatModel: "Entry chat",
    openRouterToneModel: "Tone analysis",
    openRouterSummaryModel: "Entry summaries",
    openRouterPromptModel: "Get Inspired",
    openRouterBookModel: "Book weaving",
    inheritDefaultModel: "Use default model",
    searchModels: "Search models...",
    noModelsFound: "No models found",
    loadingModels: "Loading models...",
    autoTagMaxTags: "Automatic Tag Limit",
    aiTask_tag: "Tags",
    aiTask_writing: "Rephrasing",
    aiTask_chat: "Chat",
    aiTask_tone: "Tone and mood",
    aiTask_summary: "Summaries",
    aiTask_prompt: "Prompts",
    aiTask_book: "Books",
    aiTask_embedding: "Search by meaning",
    aiTask_transcription: "Transcription",
    aiTask_moderation: "Report pre-check",
    aiTaskNotRecorded: "Not recorded",
    usageByTask: "By task",
    usageTask: "Task",
    usageByTaskNotRecorded: "“Not recorded”: calls made before Thoughty recorded the task of each call.",
  },
  fr: {
    aiConfiguration: "Configuration IA",
    openRouterApiKey: "Clé API OpenRouter",
    personalKeyActive: "Clé personnelle active",
    serverKeyActive: "Clé du serveur utilisée",
    aiUnavailable: "Aucune clé API disponible",
    openRouterKeyPlaceholder: "sk-or-v1-...",
    saveApiKey: "Enregistrer la clé",
    replaceApiKey: "Remplacer la clé",
    removeApiKey: "Supprimer la clé",
    showApiKey: "Afficher la clé API",
    hideApiKey: "Masquer la clé API",
    apiKeySaved: "Clé API enregistrée",
    apiKeyRemoved: "Clé API supprimée",
    apiKeySaveError: "Impossible d'enregistrer la clé API",
    apiKeyRemoveError: "Impossible de supprimer la clé API",
    createOpenRouterKey: "Clés OpenRouter",
    usageDashboard: "Tableau d'utilisation",
    refreshUsage: "Actualiser l'utilisation",
    thoughtyUsagePeriod: "Activité Thoughty des {days} derniers jours",
    totalTokens: "Total de tokens",
    promptTokens: "Tokens d'entrée",
    completionTokens: "Tokens de réponse",
    reasoningTokens: "Tokens de raisonnement",
    requests: "Requêtes",
    thoughtyCost: "Coût Thoughty",
    openRouterKeyUsage: "Utilisation de la clé OpenRouter",
    allTimeCost: "Dépenses totales",
    monthlyCost: "Ce mois-ci",
    dailyCost: "Aujourd'hui",
    remainingLimit: "Limite restante",
    unlimited: "Illimitée",
    usageUnavailable: "L'utilisation est temporairement indisponible",
    openRouterModel: "Modèle",
    openRouterTaskModels: "Modèles par tâche",
    openRouterTaskModelsDescription:
      "Remplacements facultatifs pour les tâches IA. Laissez vide pour utiliser le modèle par défaut ci-dessus.",
    openRouterTagModel: "Tags",
    openRouterWritingModel: "Corrections d'écriture",
    openRouterChatModel: "Chat d'entrée",
    openRouterToneModel: "Analyse du ton",
    openRouterSummaryModel: "Résumés d'entrées",
    openRouterPromptModel: "S'inspirer",
    openRouterBookModel: "Tissage du livre",
    inheritDefaultModel: "Utiliser le modèle par défaut",
    searchModels: "Rechercher des modèles...",
    noModelsFound: "Aucun modèle trouvé",
    loadingModels: "Chargement des modèles...",
    autoTagMaxTags: "Limite de tags automatiques",
    aiTask_tag: "Tags",
    aiTask_writing: "Reformulation",
    aiTask_chat: "Discussion",
    aiTask_tone: "Ton et humeur",
    aiTask_summary: "Résumés",
    aiTask_prompt: "Suggestions",
    aiTask_book: "Livres",
    aiTask_embedding: "Recherche par le sens",
    aiTask_transcription: "Transcription",
    aiTask_moderation: "Pré-examen des signalements",
    aiTaskNotRecorded: "Non enregistrée",
    usageByTask: "Par tâche",
    usageTask: "Tâche",
    usageByTaskNotRecorded: "« Non enregistrée » : appels faits avant que Thoughty n’enregistre la tâche de chaque appel.",
  },
  es: {
    aiConfiguration: "Configuración de la IA",
    openRouterApiKey: "Clave de API de OpenRouter",
    personalKeyActive: "Clave personal activa",
    serverKeyActive: "Usando la clave del servidor",
    aiUnavailable: "No hay ninguna clave de API disponible",
    openRouterKeyPlaceholder: "sk-or-v1-...",
    saveApiKey: "Guardar la clave",
    replaceApiKey: "Reemplazar la clave",
    removeApiKey: "Quitar la clave",
    showApiKey: "Mostrar la clave de API",
    hideApiKey: "Ocultar la clave de API",
    apiKeySaved: "Clave de API guardada",
    apiKeyRemoved: "Clave de API quitada",
    apiKeySaveError: "No se pudo guardar la clave de API",
    apiKeyRemoveError: "No se pudo quitar la clave de API",
    createOpenRouterKey: "Claves de OpenRouter",
    usageDashboard: "Panel de uso",
    refreshUsage: "Actualizar el uso",
    thoughtyUsagePeriod: "Actividad de Thoughty en los últimos {days} días",
    totalTokens: "Tokens en total",
    promptTokens: "Tokens de entrada",
    completionTokens: "Tokens de respuesta",
    reasoningTokens: "Tokens de razonamiento",
    requests: "Solicitudes",
    thoughtyCost: "Costo en Thoughty",
    openRouterKeyUsage: "Uso de la clave de OpenRouter",
    allTimeCost: "Gasto total",
    monthlyCost: "Este mes",
    dailyCost: "Hoy",
    remainingLimit: "Límite restante",
    unlimited: "Ilimitado",
    usageUnavailable: "El uso no está disponible por el momento",
    openRouterModel: "Modelo",
    openRouterTaskModels: "Modelos por tarea",
    openRouterTaskModelsDescription:
      "Opciones para tareas de IA concretas. Déjalas en blanco para usar el modelo predeterminado de arriba.",
    openRouterTagModel: "Etiquetas",
    openRouterWritingModel: "Correcciones de escritura",
    openRouterChatModel: "Chat sobre una entrada",
    openRouterToneModel: "Análisis del tono",
    openRouterSummaryModel: "Resúmenes de entradas",
    openRouterPromptModel: "Inspírate",
    openRouterBookModel: "Tejido del libro",
    inheritDefaultModel: "Usar el modelo predeterminado",
    searchModels: "Buscar modelos...",
    noModelsFound: "No se encontró ningún modelo",
    loadingModels: "Cargando modelos...",
    autoTagMaxTags: "Límite de etiquetas automáticas",
    aiTask_tag: "Etiquetas",
    aiTask_writing: "Reformulación",
    aiTask_chat: "Chat",
    aiTask_tone: "Tono y estado de ánimo",
    aiTask_summary: "Resúmenes",
    aiTask_prompt: "Ideas para escribir",
    aiTask_book: "Libros",
    aiTask_embedding: "Búsqueda por significado",
    aiTask_transcription: "Transcripción",
    aiTask_moderation: "Revisión previa de reportes",
    aiTaskNotRecorded: "Sin registrar",
    usageByTask: "Por tarea",
    usageTask: "Tarea",
    usageByTaskNotRecorded:
      "«Sin registrar»: llamadas hechas antes de que Thoughty registrara la tarea de cada llamada.",
  },
};
