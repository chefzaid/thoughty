import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'auto-tag',
  category: 'ai',
  title: 'Etiquetar entradas con IA',
  summary: 'Deja que la IA sugiera etiquetas para lo que escribes, o que etiquete cada entrada nueva al guardarla.',
  route: '/journal',
  related: ['tags', 'rephrase', 'ai-key-and-models', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Sugerir etiquetas para un borrador',
      steps: [
        'Escribe tu entrada en el editor.',
        'Pulsa **Etiquetar automáticamente** junto al campo de etiquetas.',
        'Las etiquetas sugeridas se suman a las que ya elegiste. Quita las que no quieras antes de guardar.',
      ],
      paragraphs: [
        'La IA lee el borrador y las etiquetas que ya tiene, y sugiere etiquetas sobre lo que trata la entrada y lo que significa para ti.',
      ],
    },
    {
      heading: 'Etiquetar cada entrada al guardarla',
      steps: [
        'Abre **Perfil** › **Configuración de la IA**.',
        'Pon en **Límite de etiquetas automáticas** el máximo de etiquetas que la IA puede añadir a una entrada, hasta 10.',
        'Pulsa **Guardar los cambios** al final de la página.',
      ],
      paragraphs: [
        'A partir de entonces, cada entrada que guardas recibe de la IA hasta ese número de etiquetas. Con 0, el valor predeterminado, no se etiqueta nada al guardar, y **Etiquetar automáticamente** sugiere hasta 5 etiquetas.',
      ],
    },
  ],
  tips: [
    '**Organizar las etiquetas del diario**, en la página de etiquetas, va más allá: propone un conjunto compacto de etiquetas para tus 300 entradas más recientes, y revisas cada cambio antes de que se aplique.',
  ],
  limits: [
    '**Etiquetar automáticamente** necesita antes algo de texto.',
    'En un diario cuya **IA** está **Desactivada** o en **Preguntar cada vez**, las entradas no se etiquetan al guardar. Con **Preguntar cada vez**, **Etiquetar automáticamente** muestra primero lo que enviaría.',
    'En un diario con **Solo mi propio modelo**, el etiquetado al guardar se ejecuta en tu navegador después de guardar la entrada, así que solo mientras Thoughty está abierto.',
  ],
};

export default article;
