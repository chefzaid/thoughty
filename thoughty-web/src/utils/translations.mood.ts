import type { Language } from './translations';

export type MoodTranslationKey =
  | 'moodLegend'
  | 'moodLabel'
  | 'moodLevel1'
  | 'moodLevel2'
  | 'moodLevel3'
  | 'moodLevel4'
  | 'moodLevel5'
  | 'moodClear'
  | 'moodOutOfFive'
  | 'feelingsLegend'
  | 'feelingsCustomLabel'
  | 'feelingsCustomPlaceholder'
  | 'feelingsAdd'
  | 'feelingsRemove'
  | 'feelingsLimit'
  | 'feelingsLabel'
  | 'feelingJoyful'
  | 'feelingGrateful'
  | 'feelingCalm'
  | 'feelingHopeful'
  | 'feelingProud'
  | 'feelingLoved'
  | 'feelingEnergized'
  | 'feelingContent'
  | 'feelingCurious'
  | 'feelingRelieved'
  | 'feelingTired'
  | 'feelingStressed'
  | 'feelingAnxious'
  | 'feelingSad'
  | 'feelingLonely'
  | 'feelingAngry'
  | 'feelingFrustrated'
  | 'feelingOverwhelmed'
  | 'feelingBored'
  | 'feelingConfused'
  | 'moodFilterLabel'
  | 'moodFilterAll'
  | 'moodFilterAny'
  | 'moodFilterNone'
  | 'moodFilterHigh'
  | 'moodFilterLow'
  | 'revisionMood'
  | 'statsMoodTitle'
  | 'statsMoodIntro'
  | 'statsMoodEmpty'
  | 'statsMoodAverage'
  | 'statsMoodRecorded'
  | 'statsMoodOverTime'
  | 'statsMoodMonthPoint_one'
  | 'statsMoodMonthPoint_other'
  | 'statsMoodChartLabel'
  | 'statsMoodByWeekday'
  | 'statsMoodWeekdayRow_one'
  | 'statsMoodWeekdayRow_other'
  | 'statsMoodWeekdayEmpty'
  | 'statsTopFeelings'
  | 'statsTopFeelingsEmpty'
  | 'statsFeelingRow_one'
  | 'statsFeelingRow_other'
  | 'statsMoodTagsTitle'
  | 'statsMoodTagsIntro'
  | 'statsMoodTagsEmpty'
  | 'statsMoodTagsListEmpty'
  | 'statsMoodTagsCount_one'
  | 'statsMoodTagsCount_other'
  | 'statsMoodTagsOpen'
  | 'statsMoodEarlier'
  | 'statsMoodLater'
  | 'reviewMoodRecordedSource'
  | 'reviewMoodAiSource'
  | 'reviewMoodRecordedSummary'
  | 'reviewMoodRecordedChartLabel'
  | 'reviewMoodRecordedFeelings'
  | 'reviewMoodRecordHint';

export const moodTranslations: Record<Language, Record<MoodTranslationKey, string>> = {
  en: {
    moodLegend: 'Mood (optional)',
    moodLabel: 'Mood',
    moodLevel1: 'Very low',
    moodLevel2: 'Low',
    moodLevel3: 'Okay',
    moodLevel4: 'Good',
    moodLevel5: 'Very good',
    moodClear: 'Remove the mood',
    moodOutOfFive: '{value} out of 5',
    feelingsLegend: 'Feelings (optional)',
    feelingsCustomLabel: 'Add a feeling in your own words',
    feelingsCustomPlaceholder: 'Another feeling…',
    feelingsAdd: 'Add',
    feelingsRemove: 'Remove the feeling {feeling}',
    feelingsLimit: 'Up to {count} feelings per entry.',
    feelingsLabel: 'Feelings',
    feelingJoyful: 'joyful',
    feelingGrateful: 'grateful',
    feelingCalm: 'calm',
    feelingHopeful: 'hopeful',
    feelingProud: 'proud',
    feelingLoved: 'loved',
    feelingEnergized: 'energized',
    feelingContent: 'content',
    feelingCurious: 'curious',
    feelingRelieved: 'relieved',
    feelingTired: 'tired',
    feelingStressed: 'stressed',
    feelingAnxious: 'anxious',
    feelingSad: 'sad',
    feelingLonely: 'lonely',
    feelingAngry: 'angry',
    feelingFrustrated: 'frustrated',
    feelingOverwhelmed: 'overwhelmed',
    feelingBored: 'bored',
    feelingConfused: 'confused',
    moodFilterLabel: 'Filter by mood',
    moodFilterAll: 'All moods',
    moodFilterAny: 'With a mood',
    moodFilterNone: 'Without a mood',
    moodFilterHigh: 'Good or very good',
    moodFilterLow: 'Low or very low',
    revisionMood: 'Mood: {mood}',
    statsMoodTitle: 'Recorded moods',
    statsMoodIntro: 'From the moods you chose for your entries, on a scale from 1 (very low) to 5 (very good). No AI is involved.',
    statsMoodEmpty: 'Choose a mood when you write an entry to see how it changes over time.',
    statsMoodAverage: 'Average mood',
    statsMoodRecorded: 'Entries with a mood',
    statsMoodOverTime: 'Mood over time',
    statsMoodMonthPoint_one: '{month}: average {average} out of 5 ({label}) from {count} entry',
    statsMoodMonthPoint_other: '{month}: average {average} out of 5 ({label}) from {count} entries',
    statsMoodChartLabel: 'Average mood by month, from 1 (very low) to 5 (very good): {months}',
    statsMoodByWeekday: 'Mood by weekday',
    statsMoodWeekdayRow_one: '{weekday}: average {average} out of 5 from {count} entry',
    statsMoodWeekdayRow_other: '{weekday}: average {average} out of 5 from {count} entries',
    statsMoodWeekdayEmpty: '{weekday}: no mood recorded',
    statsTopFeelings: 'Most frequent feelings',
    statsTopFeelingsEmpty: 'Name a feeling with your entries to see the ones you come back to.',
    statsFeelingRow_one: '{feeling}: {count} entry',
    statsFeelingRow_other: '{feeling}: {count} entries',
    statsMoodTagsTitle: 'Tags and moods',
    statsMoodTagsIntro: 'The tags on most entries where you chose a good or very good mood, and on most where you chose a low or very low one. A tag can be in both lists; tags on a single entry are left out.',
    statsMoodTagsEmpty: 'When a tag comes back on a few entries with a good or a low mood, it will show here.',
    statsMoodTagsListEmpty: 'No tag on two of these entries yet.',
    statsMoodTagsCount_one: '{count} entry',
    statsMoodTagsCount_other: '{count} entries',
    statsMoodTagsOpen: 'Show entries tagged {tag}',
    statsMoodEarlier: 'Earlier months',
    statsMoodLater: 'Later months',
    reviewMoodRecordedSource: 'From the moods you recorded, without AI',
    reviewMoodAiSource: 'AI reading of a sample of your entries',
    reviewMoodRecordedSummary: 'Your average mood was {average} out of 5 ({label}), across {entries} with a mood.',
    reviewMoodRecordedChartLabel: 'Average recorded mood by month, from very low to very good: {moods}',
    reviewMoodRecordedFeelings: 'Feelings you named most: {feelings}',
    reviewMoodRecordHint: 'Choose a mood when you write, and the year in review draws this arc from your own moods, without AI.',
  },
  fr: {
    moodLegend: 'Humeur (facultative)',
    moodLabel: 'Humeur',
    moodLevel1: 'Très basse',
    moodLevel2: 'Basse',
    moodLevel3: 'Moyenne',
    moodLevel4: 'Bonne',
    moodLevel5: 'Très bonne',
    moodClear: 'Retirer l’humeur',
    moodOutOfFive: '{value} sur 5',
    feelingsLegend: 'Ressentis (facultatifs)',
    feelingsCustomLabel: 'Ajouter un ressenti avec vos mots',
    feelingsCustomPlaceholder: 'Un autre ressenti…',
    feelingsAdd: 'Ajouter',
    feelingsRemove: 'Retirer le ressenti {feeling}',
    feelingsLimit: 'Jusqu’à {count} ressentis par entrée.',
    feelingsLabel: 'Ressentis',
    feelingJoyful: 'joie',
    feelingGrateful: 'gratitude',
    feelingCalm: 'calme',
    feelingHopeful: 'espoir',
    feelingProud: 'fierté',
    feelingLoved: 'amour',
    feelingEnergized: 'énergie',
    feelingContent: 'contentement',
    feelingCurious: 'curiosité',
    feelingRelieved: 'soulagement',
    feelingTired: 'fatigue',
    feelingStressed: 'stress',
    feelingAnxious: 'anxiété',
    feelingSad: 'tristesse',
    feelingLonely: 'solitude',
    feelingAngry: 'colère',
    feelingFrustrated: 'frustration',
    feelingOverwhelmed: 'accablement',
    feelingBored: 'ennui',
    feelingConfused: 'confusion',
    moodFilterLabel: 'Filtrer par humeur',
    moodFilterAll: 'Toutes les humeurs',
    moodFilterAny: 'Avec une humeur',
    moodFilterNone: 'Sans humeur',
    moodFilterHigh: 'Bonne ou très bonne',
    moodFilterLow: 'Basse ou très basse',
    revisionMood: 'Humeur : {mood}',
    statsMoodTitle: 'Humeurs notées',
    statsMoodIntro: 'D’après les humeurs que vous avez choisies pour vos entrées, sur une échelle de 1 (très basse) à 5 (très bonne). Aucune IA n’intervient.',
    statsMoodEmpty: 'Choisissez une humeur en écrivant une entrée pour voir comment elle évolue.',
    statsMoodAverage: 'Humeur moyenne',
    statsMoodRecorded: 'Entrées avec une humeur',
    statsMoodOverTime: 'Humeur au fil du temps',
    statsMoodMonthPoint_one: '{month} : moyenne de {average} sur 5 ({label}) sur {count} entrée',
    statsMoodMonthPoint_other: '{month} : moyenne de {average} sur 5 ({label}) sur {count} entrées',
    statsMoodChartLabel: 'Humeur moyenne par mois, de 1 (très basse) à 5 (très bonne) : {months}',
    statsMoodByWeekday: 'Humeur par jour de la semaine',
    statsMoodWeekdayRow_one: '{weekday} : moyenne de {average} sur 5 sur {count} entrée',
    statsMoodWeekdayRow_other: '{weekday} : moyenne de {average} sur 5 sur {count} entrées',
    statsMoodWeekdayEmpty: '{weekday} : aucune humeur notée',
    statsTopFeelings: 'Ressentis les plus fréquents',
    statsTopFeelingsEmpty: 'Nommez un ressenti avec vos entrées pour voir ceux qui reviennent.',
    statsFeelingRow_one: '{feeling} : {count} entrée',
    statsFeelingRow_other: '{feeling} : {count} entrées',
    statsMoodTagsTitle: 'Tags et humeurs',
    statsMoodTagsIntro: 'Les tags présents sur le plus d’entrées où vous avez choisi une humeur bonne ou très bonne, et sur le plus d’entrées où vous avez choisi une humeur basse ou très basse. Un tag peut figurer dans les deux listes ; les tags d’une seule entrée sont laissés de côté.',
    statsMoodTagsEmpty: 'Quand un tag reviendra sur quelques entrées à l’humeur bonne ou basse, il apparaîtra ici.',
    statsMoodTagsListEmpty: 'Aucun tag sur deux de ces entrées pour l’instant.',
    statsMoodTagsCount_one: '{count} entrée',
    statsMoodTagsCount_other: '{count} entrées',
    statsMoodTagsOpen: 'Voir les entrées avec le tag {tag}',
    statsMoodEarlier: 'Mois précédents',
    statsMoodLater: 'Mois suivants',
    reviewMoodRecordedSource: 'D’après les humeurs que vous avez notées, sans IA',
    reviewMoodAiSource: 'Lecture par l’IA d’un échantillon de vos entrées',
    reviewMoodRecordedSummary: 'Votre humeur moyenne était de {average} sur 5 ({label}), sur {entries} avec une humeur.',
    reviewMoodRecordedChartLabel: 'Humeur notée moyenne par mois, de très basse à très bonne : {moods}',
    reviewMoodRecordedFeelings: 'Les ressentis que vous avez le plus nommés : {feelings}',
    reviewMoodRecordHint: 'Choisissez une humeur en écrivant, et le bilan de l’année trace cette courbe à partir de vos propres humeurs, sans IA.',
  },
  es: {
    moodLegend: 'Estado de ánimo (opcional)',
    moodLabel: 'Estado de ánimo',
    moodLevel1: 'Muy bajo',
    moodLevel2: 'Bajo',
    moodLevel3: 'Regular',
    moodLevel4: 'Bueno',
    moodLevel5: 'Muy bueno',
    moodClear: 'Quitar el estado de ánimo',
    moodOutOfFive: '{value} de 5',
    feelingsLegend: 'Emociones (opcional)',
    feelingsCustomLabel: 'Añade una emoción con tus propias palabras',
    feelingsCustomPlaceholder: 'Otra emoción…',
    feelingsAdd: 'Añadir',
    feelingsRemove: 'Quitar la emoción {feeling}',
    feelingsLimit: 'Hasta {count} emociones por entrada.',
    feelingsLabel: 'Emociones',
    feelingJoyful: 'alegría',
    feelingGrateful: 'gratitud',
    feelingCalm: 'calma',
    feelingHopeful: 'esperanza',
    feelingProud: 'orgullo',
    feelingLoved: 'cariño',
    feelingEnergized: 'energía',
    feelingContent: 'satisfacción',
    feelingCurious: 'curiosidad',
    feelingRelieved: 'alivio',
    feelingTired: 'cansancio',
    feelingStressed: 'estrés',
    feelingAnxious: 'ansiedad',
    feelingSad: 'tristeza',
    feelingLonely: 'soledad',
    feelingAngry: 'enojo',
    feelingFrustrated: 'frustración',
    feelingOverwhelmed: 'agobio',
    feelingBored: 'aburrimiento',
    feelingConfused: 'confusión',
    moodFilterLabel: 'Filtrar por estado de ánimo',
    moodFilterAll: 'Todos los estados de ánimo',
    moodFilterAny: 'Con estado de ánimo',
    moodFilterNone: 'Sin estado de ánimo',
    moodFilterHigh: 'Bueno o muy bueno',
    moodFilterLow: 'Bajo o muy bajo',
    revisionMood: 'Estado de ánimo: {mood}',
    statsMoodTitle: 'Estados de ánimo anotados',
    statsMoodIntro:
      'A partir de los estados de ánimo que elegiste para tus entradas, en una escala del 1 (muy bajo) al 5 (muy bueno). Sin nada de IA.',
    statsMoodEmpty: 'Elige un estado de ánimo al escribir una entrada para ver cómo cambia con el tiempo.',
    statsMoodAverage: 'Estado de ánimo medio',
    statsMoodRecorded: 'Entradas con estado de ánimo',
    statsMoodOverTime: 'Estado de ánimo a lo largo del tiempo',
    statsMoodMonthPoint_one: '{month}: media de {average} sobre 5 ({label}) en {count} entrada',
    statsMoodMonthPoint_other: '{month}: media de {average} sobre 5 ({label}) en {count} entradas',
    statsMoodChartLabel: 'Estado de ánimo medio por mes, del 1 (muy bajo) al 5 (muy bueno): {months}',
    statsMoodByWeekday: 'Estado de ánimo por día de la semana',
    statsMoodWeekdayRow_one: '{weekday}: media de {average} sobre 5 en {count} entrada',
    statsMoodWeekdayRow_other: '{weekday}: media de {average} sobre 5 en {count} entradas',
    statsMoodWeekdayEmpty: '{weekday}: ningún estado de ánimo anotado',
    statsTopFeelings: 'Emociones más frecuentes',
    statsTopFeelingsEmpty: 'Nombra una emoción en tus entradas para ver las que se repiten.',
    statsFeelingRow_one: '{feeling}: {count} entrada',
    statsFeelingRow_other: '{feeling}: {count} entradas',
    statsMoodTagsTitle: 'Etiquetas y estados de ánimo',
    statsMoodTagsIntro:
      'Las etiquetas de la mayoría de las entradas en las que elegiste un estado de ánimo bueno o muy bueno, y de la mayoría de aquellas en las que elegiste uno bajo o muy bajo. Una etiqueta puede estar en ambas listas; se excluyen las etiquetas de una sola entrada.',
    statsMoodTagsEmpty:
      'Cuando una etiqueta se repita en algunas entradas con un estado de ánimo bueno o bajo, aparecerá aquí.',
    statsMoodTagsListEmpty: 'Todavía no hay ninguna etiqueta en dos de estas entradas.',
    statsMoodTagsCount_one: '{count} entrada',
    statsMoodTagsCount_other: '{count} entradas',
    statsMoodTagsOpen: 'Mostrar las entradas con la etiqueta {tag}',
    statsMoodEarlier: 'Meses anteriores',
    statsMoodLater: 'Meses posteriores',
    reviewMoodRecordedSource: 'A partir de los estados de ánimo que anotaste, sin IA',
    reviewMoodAiSource: 'Lectura con IA de una muestra de tus entradas',
    reviewMoodRecordedSummary:
      'Tu estado de ánimo medio fue de {average} sobre 5 ({label}), en {entries} con estado de ánimo.',
    reviewMoodRecordedChartLabel: 'Estado de ánimo anotado medio por mes, de muy bajo a muy bueno: {moods}',
    reviewMoodRecordedFeelings: 'Las emociones que más nombraste: {feelings}',
    reviewMoodRecordHint:
      'Elige un estado de ánimo al escribir, y el resumen del año traza esta curva con tus propios estados de ánimo, sin IA.',
  },
};
