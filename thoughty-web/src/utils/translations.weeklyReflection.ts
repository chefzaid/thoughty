import type { Language } from "./translations";

export type WeeklyReflectionTranslationKey =
  | "weeklyReflectionTitle"
  | "weeklyReflectionRange"
  | "weeklyReflectionIntro"
  | "weeklyReflectionEmpty"
  | "weeklyReflectionPrivacy"
  | "weeklyReflectionIncludeLife"
  | "weeklyReflectionLifePrivacy"
  | "weeklyReflectionAction"
  | "weeklyReflectionAgain"
  | "weeklyReflectionReading"
  | "weeklyReflectionThemes"
  | "weeklyReflectionQuestion"
  | "weeklyReflectionError"
  | "weeklyReflectionLoadError";

export const weeklyReflectionTranslations: Record<Language, Record<WeeklyReflectionTranslationKey, string>> = {
  en: {
    weeklyReflectionTitle: "Your week",
    weeklyReflectionRange: "{start} to {end}",
    weeklyReflectionIntro: "Look back on the past seven days with AI: the themes that came back, a few words on how the week went, and one question for the week ahead.",
    weeklyReflectionEmpty: "Nothing written in the past seven days yet. Once you write, you can look back on your week here.",
    weeklyReflectionPrivacy: "Sends up to 21 entries of these seven days, 1,000 characters each, to the AI provider; locked entries are never sent. The reflection is kept until you ask again.",
    weeklyReflectionIncludeLife: "Include Life tracking area scores and log highlights",
    weeklyReflectionLifePrivacy: "Also sends non-sensitive area scores and log highlights from these seven days; sensitive areas and areas linked to diaries with AI off are never sent.",
    weeklyReflectionAction: "Reflect on my week",
    weeklyReflectionAgain: "Reflect again",
    weeklyReflectionReading: "Reading your week…",
    weeklyReflectionThemes: "What came back",
    weeklyReflectionQuestion: "A question for the week ahead",
    weeklyReflectionError: "Your week could not be read right now. Please try again in a moment.",
    weeklyReflectionLoadError: "Your week could not be loaded.",
  },
  fr: {
    weeklyReflectionTitle: "Votre semaine",
    weeklyReflectionRange: "Du {start} au {end}",
    weeklyReflectionIntro: "Revenez sur les sept derniers jours avec l’IA : les thèmes qui sont revenus, quelques mots sur la façon dont la semaine s’est passée, et une question pour la semaine qui vient.",
    weeklyReflectionEmpty: "Rien d’écrit ces sept derniers jours pour l’instant. Dès que vous écrirez, vous pourrez revenir ici sur votre semaine.",
    weeklyReflectionPrivacy: "Envoie au fournisseur d’IA jusqu’à 21 entrées de ces sept jours, 1 000 caractères chacune ; les entrées verrouillées ne sont jamais envoyées. Le bilan est gardé jusqu’à ce que vous le demandiez à nouveau.",
    weeklyReflectionIncludeLife: "Inclure les scores par domaine et faits marquants du suivi de vie",
    weeklyReflectionLifePrivacy: "Envoie aussi les scores des domaines non sensibles et les éléments de journaux de ces sept jours ; les domaines sensibles et ceux liés à un journal sans IA ne sont jamais envoyés.",
    weeklyReflectionAction: "Faire le bilan de ma semaine",
    weeklyReflectionAgain: "Refaire le bilan",
    weeklyReflectionReading: "Lecture de votre semaine…",
    weeklyReflectionThemes: "Ce qui est revenu",
    weeklyReflectionQuestion: "Une question pour la semaine qui vient",
    weeklyReflectionError: "Votre semaine n’a pas pu être lue pour le moment. Réessayez dans un instant.",
    weeklyReflectionLoadError: "Votre semaine n’a pas pu être chargée.",
  },
  es: {
    weeklyReflectionTitle: "Tu semana",
    weeklyReflectionRange: "Del {start} al {end}",
    weeklyReflectionIntro:
      "Mira atrás a los últimos siete días con la IA: los temas que se repitieron, unas palabras sobre cómo fue la semana y una pregunta para la semana que empieza.",
    weeklyReflectionEmpty:
      "Todavía no escribiste nada en los últimos siete días. Cuando escribas, podrás repasar aquí tu semana.",
    weeklyReflectionPrivacy:
      "Envía al proveedor de IA hasta 21 entradas de estos siete días, de 1000 caracteres cada una; las entradas bloqueadas nunca se envían. La reflexión se guarda hasta que vuelvas a pedirla.",
    weeklyReflectionIncludeLife: "Incluir puntuaciones por ámbito y destacados del seguimiento vital",
    weeklyReflectionLifePrivacy:
      "También envía las puntuaciones de ámbitos no sensibles y elementos de registros de estos siete días; los ámbitos sensibles y los vinculados a diarios sin IA nunca se envían.",
    weeklyReflectionAction: "Reflexionar sobre mi semana",
    weeklyReflectionAgain: "Volver a reflexionar",
    weeklyReflectionReading: "Leyendo tu semana…",
    weeklyReflectionThemes: "Lo que se repitió",
    weeklyReflectionQuestion: "Una pregunta para la semana que empieza",
    weeklyReflectionError: "No se pudo leer tu semana en este momento. Vuelve a intentarlo en un rato.",
    weeklyReflectionLoadError: "No se pudo cargar tu semana.",
  },
};
