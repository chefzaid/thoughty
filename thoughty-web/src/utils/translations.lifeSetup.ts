import type { Language } from './translations';

/** Life tracking's setup (ADR 0029 › Templates): the onboarding of a writer with nothing set up, and templates added later. */
export type LifeSetupTranslationKey =
  | 'lifeSetupIntro'
  | 'lifeSetupAddTitle'
  | 'lifeSetupAddIntro'
  | 'lifeSetupStep'
  | 'lifeSetupStartTitle'
  | 'lifeSetupStartLegend'
  | 'lifeSetupOwnChoice'
  | 'lifeSetupOwnChoiceHelp'
  | 'lifeSetupAreasLegend'
  | 'lifeSetupAreaOwned'
  | 'lifeSetupChooseStart'
  | 'lifeSetupChooseArea'
  | 'lifeSetupNext'
  | 'lifeSetupMetricsTitle'
  | 'lifeSetupMetricsIntro'
  | 'lifeSetupNoMetrics'
  | 'lifeSetupOwnBadge'
  | 'lifeSetupOwnMetricName'
  | 'lifeSetupOwnMetricAdd'
  | 'lifeSetupOwnMetricAddNamed'
  | 'lifeSetupOwnMetricRequired'
  | 'lifeSetupOwnMetricTaken'
  | 'lifeSetupOwnMetricAdded'
  | 'lifeSetupOwnMetricRemoved'
  | 'lifeSetupBack'
  | 'lifeSetupApply'
  | 'lifeSetupApplying'
  | 'lifeSetupFailed'
  | 'lifeSetupAreaCount_one'
  | 'lifeSetupAreaCount_other'
  | 'lifeSetupChosen'
  | 'lifeSetupDone'
  | 'lifeSetupKept'
  | 'lifeSetupUndo'
  | 'lifeSetupUndone'
  | 'lifeSetupUndoneKept_one'
  | 'lifeSetupUndoneKept_other'
  | 'lifeSetupUndoFailed'
  | 'lifeSetupDismiss'
  | 'lifeSetupAiTitle'
  | 'lifeSetupAiHint'
  | 'lifeSetupAiPlaceholder'
  | 'lifeSetupAiAction'
  | 'lifeSetupAiSuggesting'
  | 'lifeSetupAiTooShort'
  | 'lifeSetupAiReady'
  | 'lifeSetupAiFailed';

export const lifeSetupTranslations: Record<Language, Record<LifeSetupTranslationKey, string>> = {
  en: {
    lifeSetupIntro: 'Start in a few minutes: pick a template or the areas you care about, then the metrics to track in each. Everything can be renamed, changed or removed afterwards, and you can also add an area of your own.',
    lifeSetupAddTitle: 'Add from a template',
    lifeSetupAddIntro: 'Add ready-made areas and metrics. What you already have is kept as it is: an area or metric with the same name is not added again.',
    lifeSetupStep: 'Step {step} of 2',
    lifeSetupStartTitle: 'Choose where to start',
    lifeSetupStartLegend: 'Start from',
    lifeSetupOwnChoice: 'Choose the areas myself',
    lifeSetupOwnChoiceHelp: 'Pick any of the areas, each with its metrics.',
    lifeSetupAreasLegend: 'Areas',
    lifeSetupAreaOwned: 'You have this area: only its missing metrics are added.',
    lifeSetupChooseStart: 'Choose a template, or choose the areas yourself.',
    lifeSetupChooseArea: 'Choose at least one area.',
    lifeSetupNext: 'Next: choose the metrics',
    lifeSetupMetricsTitle: 'Choose the metrics',
    lifeSetupMetricsIntro: 'Untick what you do not want to track and add your own. Each metric can be changed or archived later.',
    lifeSetupNoMetrics: 'No metric chosen: the area is added empty.',
    lifeSetupOwnBadge: 'your own',
    lifeSetupOwnMetricName: 'Your own metric',
    lifeSetupOwnMetricAdd: 'Add',
    lifeSetupOwnMetricAddNamed: 'Add your own metric to {area}',
    lifeSetupOwnMetricRequired: 'Give your metric a name.',
    lifeSetupOwnMetricTaken: 'This area already has a metric with this name.',
    lifeSetupOwnMetricAdded: '{name} added to {area}.',
    lifeSetupOwnMetricRemoved: '{name} removed from {area}.',
    lifeSetupBack: 'Back',
    lifeSetupApply: 'Start tracking',
    lifeSetupApplying: 'Adding…',
    lifeSetupFailed: 'The template could not be added. Try again.',
    lifeSetupAreaCount_one: '{count} area',
    lifeSetupAreaCount_other: '{count} areas',
    lifeSetupChosen: 'Chosen: {areas}, {metrics}.',
    lifeSetupDone: 'Added: {areas}, {metrics}.',
    lifeSetupKept: 'Already yours and kept as they were: {areas}, {metrics}.',
    lifeSetupUndo: 'Undo',
    lifeSetupUndone: 'The template was taken back.',
    lifeSetupUndoneKept_one: '{count} metric with values recorded since was kept.',
    lifeSetupUndoneKept_other: '{count} metrics with values recorded since were kept.',
    lifeSetupUndoFailed: 'This could not be undone. Try again.',
    lifeSetupDismiss: 'Close',
    lifeSetupAiTitle: 'Or describe your life and goals (AI)',
    lifeSetupAiHint: 'Tell AI in a sentence or two what you want to track. Only this description is sent to the AI provider, and you review every area and metric on the next step before anything is added.',
    lifeSetupAiPlaceholder: 'e.g. Freelance developer training for a half marathon, reading more books and saving for a home.',
    lifeSetupAiAction: 'Suggest areas & metrics',
    lifeSetupAiSuggesting: 'Suggesting…',
    lifeSetupAiTooShort: 'Write a few more words about your life or goals so AI has enough to go on.',
    lifeSetupAiReady: 'Suggested areas and metrics are ready to review.',
    lifeSetupAiFailed: 'Could not suggest areas and metrics right now. Check your AI settings or pick a template below.',
  },
  fr: {
    lifeSetupIntro: 'Commencez en quelques minutes : choisissez un modèle ou les domaines qui comptent pour vous, puis les indicateurs à suivre dans chacun. Tout peut être renommé, modifié ou supprimé ensuite, et vous pouvez aussi ajouter un domaine à vous.',
    lifeSetupAddTitle: 'Ajouter depuis un modèle',
    lifeSetupAddIntro: 'Ajoutez des domaines et des indicateurs tout prêts. Ce que vous avez déjà reste tel quel : un domaine ou un indicateur du même nom n’est pas ajouté une seconde fois.',
    lifeSetupStep: 'Étape {step} sur 2',
    lifeSetupStartTitle: 'Choisissez par où commencer',
    lifeSetupStartLegend: 'Commencer avec',
    lifeSetupOwnChoice: 'Choisir les domaines moi-même',
    lifeSetupOwnChoiceHelp: 'Prenez les domaines que vous voulez, chacun avec ses indicateurs.',
    lifeSetupAreasLegend: 'Domaines',
    lifeSetupAreaOwned: 'Vous avez déjà ce domaine : seuls ses indicateurs manquants sont ajoutés.',
    lifeSetupChooseStart: 'Choisissez un modèle, ou choisissez les domaines vous-même.',
    lifeSetupChooseArea: 'Choisissez au moins un domaine.',
    lifeSetupNext: 'Suivant : choisir les indicateurs',
    lifeSetupMetricsTitle: 'Choisissez les indicateurs',
    lifeSetupMetricsIntro: 'Décochez ce que vous ne voulez pas suivre et ajoutez les vôtres. Chaque indicateur pourra être modifié ou archivé plus tard.',
    lifeSetupNoMetrics: 'Aucun indicateur choisi : le domaine est ajouté vide.',
    lifeSetupOwnBadge: 'le vôtre',
    lifeSetupOwnMetricName: 'Votre propre indicateur',
    lifeSetupOwnMetricAdd: 'Ajouter',
    lifeSetupOwnMetricAddNamed: 'Ajouter votre propre indicateur à {area}',
    lifeSetupOwnMetricRequired: 'Donnez un nom à votre indicateur.',
    lifeSetupOwnMetricTaken: 'Ce domaine a déjà un indicateur de ce nom.',
    lifeSetupOwnMetricAdded: '{name} ajouté à {area}.',
    lifeSetupOwnMetricRemoved: '{name} retiré de {area}.',
    lifeSetupBack: 'Retour',
    lifeSetupApply: 'Commencer le suivi',
    lifeSetupApplying: 'Ajout…',
    lifeSetupFailed: 'Le modèle n’a pas pu être ajouté. Réessayez.',
    lifeSetupAreaCount_one: '{count} domaine',
    lifeSetupAreaCount_other: '{count} domaines',
    lifeSetupChosen: 'Choisis : {areas}, {metrics}.',
    lifeSetupDone: 'Ajoutés : {areas}, {metrics}.',
    lifeSetupKept: 'Déjà à vous et gardés tels quels : {areas}, {metrics}.',
    lifeSetupUndo: 'Annuler',
    lifeSetupUndone: 'Le modèle a été retiré.',
    lifeSetupUndoneKept_one: '{count} indicateur avec des valeurs saisies depuis a été gardé.',
    lifeSetupUndoneKept_other: '{count} indicateurs avec des valeurs saisies depuis ont été gardés.',
    lifeSetupUndoFailed: 'Ceci n’a pas pu être annulé. Réessayez.',
    lifeSetupDismiss: 'Fermer',
    lifeSetupAiTitle: 'Ou décrivez votre vie et vos objectifs (IA)',
    lifeSetupAiHint: 'Expliquez à l’IA en une phrase ou deux ce que vous souhaitez suivre. Seule cette description est envoyée au fournisseur d’IA, et vous validez chaque domaine et indicateur à l’étape suivante avant tout ajout.',
    lifeSetupAiPlaceholder: 'ex. Développeur freelance préparant un semi-marathon, lisant davantage et épargnant pour un logement.',
    lifeSetupAiAction: 'Suggérer des domaines et indicateurs',
    lifeSetupAiSuggesting: 'Suggestion…',
    lifeSetupAiTooShort: 'Écrivez quelques mots de plus sur votre vie ou vos objectifs pour guider l’IA.',
    lifeSetupAiReady: 'Les domaines et indicateurs suggérés sont prêts à être vérifiés.',
    lifeSetupAiFailed: 'Impossible de suggérer des domaines et indicateurs pour le moment. Vérifiez vos réglages IA ou choisissez un modèle ci-dessous.',
  },
  es: {
    lifeSetupIntro: 'Empieza en pocos minutos: elige una plantilla o los ámbitos que te importan, y luego los indicadores que seguir en cada uno. Todo se puede renombrar, cambiar o quitar después, y también puedes añadir un ámbito propio.',
    lifeSetupAddTitle: 'Añadir desde una plantilla',
    lifeSetupAddIntro: 'Añade ámbitos e indicadores ya preparados. Lo que ya tienes se queda como está: un ámbito o indicador con el mismo nombre no se añade otra vez.',
    lifeSetupStep: 'Paso {step} de 2',
    lifeSetupStartTitle: 'Elige por dónde empezar',
    lifeSetupStartLegend: 'Empezar con',
    lifeSetupOwnChoice: 'Elegir los ámbitos yo',
    lifeSetupOwnChoiceHelp: 'Escoge los ámbitos que quieras, cada uno con sus indicadores.',
    lifeSetupAreasLegend: 'Ámbitos',
    lifeSetupAreaOwned: 'Ya tienes este ámbito: solo se añaden los indicadores que le faltan.',
    lifeSetupChooseStart: 'Elige una plantilla, o elige tú los ámbitos.',
    lifeSetupChooseArea: 'Elige al menos un ámbito.',
    lifeSetupNext: 'Siguiente: elegir los indicadores',
    lifeSetupMetricsTitle: 'Elige los indicadores',
    lifeSetupMetricsIntro: 'Desmarca lo que no quieras seguir y añade los tuyos. Cada indicador se puede cambiar o archivar más adelante.',
    lifeSetupNoMetrics: 'Ningún indicador elegido: el ámbito se añade vacío.',
    lifeSetupOwnBadge: 'tuyo',
    lifeSetupOwnMetricName: 'Tu propio indicador',
    lifeSetupOwnMetricAdd: 'Añadir',
    lifeSetupOwnMetricAddNamed: 'Añadir tu propio indicador a {area}',
    lifeSetupOwnMetricRequired: 'Ponle un nombre a tu indicador.',
    lifeSetupOwnMetricTaken: 'Este ámbito ya tiene un indicador con este nombre.',
    lifeSetupOwnMetricAdded: '{name} añadido a {area}.',
    lifeSetupOwnMetricRemoved: '{name} quitado de {area}.',
    lifeSetupBack: 'Atrás',
    lifeSetupApply: 'Empezar el seguimiento',
    lifeSetupApplying: 'Añadiendo…',
    lifeSetupFailed: 'No se pudo añadir la plantilla. Inténtalo de nuevo.',
    lifeSetupAreaCount_one: '{count} ámbito',
    lifeSetupAreaCount_other: '{count} ámbitos',
    lifeSetupChosen: 'Elegidos: {areas}, {metrics}.',
    lifeSetupDone: 'Añadidos: {areas}, {metrics}.',
    lifeSetupKept: 'Ya eran tuyos y se quedan como estaban: {areas}, {metrics}.',
    lifeSetupUndo: 'Deshacer',
    lifeSetupUndone: 'Se quitó la plantilla.',
    lifeSetupUndoneKept_one: 'Se conservó {count} indicador con valores registrados desde entonces.',
    lifeSetupUndoneKept_other: 'Se conservaron {count} indicadores con valores registrados desde entonces.',
    lifeSetupUndoFailed: 'No se pudo deshacer. Inténtalo de nuevo.',
    lifeSetupDismiss: 'Cerrar',
    lifeSetupAiTitle: 'O describe tu vida y tus objetivos (IA)',
    lifeSetupAiHint: 'Cuéntale a la IA en una o dos frases qué quieres seguir. Solo se envía esta descripción al proveedor de IA, y revisas cada ámbito e indicador en el paso siguiente antes de añadir nada.',
    lifeSetupAiPlaceholder: 'p. ej. Desarrollador independiente entrenando para una media maratón, leyendo más libros y ahorrando para una vivienda.',
    lifeSetupAiAction: 'Sugerir ámbitos e indicadores',
    lifeSetupAiSuggesting: 'Sugiriendo…',
    lifeSetupAiTooShort: 'Escribe unas palabras más sobre tu vida o tus objetivos para orientar a la IA.',
    lifeSetupAiReady: 'Los ámbitos e indicadores sugeridos están listos para revisar.',
    lifeSetupAiFailed: 'No se pudieron sugerir ámbitos e indicadores ahora. Revisa tus ajustes de IA o elige una plantilla abajo.',
  },
};
