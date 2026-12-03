import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'memoir-answers',
  category: 'books-and-memoir',
  title: 'Responder de viva voz, con preguntas de seguimiento o con una foto',
  summary: 'Graba tus respuestas, deja que la IA te pregunte qué contar después y cuenta la historia que hay detrás de una foto antigua.',
  route: '/memoir',
  related: ['memoir', 'simple-memoir', 'own-model', 'life-eras'],
  sections: [
    {
      heading: 'Escribir o grabar una respuesta',
      steps: [
        'Pulsa **Responder** bajo una pregunta y escribe en **Tu respuesta**.',
        'O pulsa **Grabar mi respuesta**, habla y luego pulsa **Detener la grabación**. También puedes **Subir una grabación** que hiciste en otro sitio.',
        'Con IA, **Convertir la grabación en texto** la escribe en tu respuesta, para que la corrijas.',
        'Si el recuerdo pertenece a otra época de tu vida, elígela en **Etapa de la vida a la que pertenece este recuerdo**.',
        'Pulsa **Guardar la respuesta**.',
      ],
    },
    {
      heading: 'Dejar que la IA te haga preguntas de seguimiento',
      steps: [
        'Escribe una parte de tu respuesta.',
        'En **Modo entrevista**, pulsa **Hazme preguntas de seguimiento**. Aparecen hasta tres preguntas sobre lo que escribiste en **Para contar más**.',
        'Pulsa **Responder a esto** junto a una: se añade al final de tu respuesta, lista para que escribas debajo.',
        '**Hazme otras preguntas** pide una nueva tanda.',
      ],
      screenshot: {
        id: 'memoir-follow-ups',
        alt: 'Una respuesta sobre una casa de piedra con una higuera y una panadería abajo, y en Modo entrevista dos preguntas de seguimiento, cada una con un botón Responder a esto.',
        caption: 'Preguntas de seguimiento sobre lo que dice la respuesta, para ayudarte a contar más.',
      },
      paragraphs: [
        'Las preguntas se ciñen a lo que escribiste: nunca inventan un nombre, un lugar ni un sentimiento. No se guarda nada una vez cerrado el formulario.',
      ],
    },
    {
      heading: 'Contar la historia de una foto',
      steps: [
        'En **Historias con fotos**, pulsa **Contar la historia de una foto**.',
        'Pulsa **Elegir una foto** y, si quieres, rellena **Describe la foto (opcional)**.',
        'En **¿Qué está pasando aquí?**, cuenta la historia, y elige su **Capítulo de la vida**.',
        'Pulsa **Guardar la historia**. Tu libro coloca la foto junto a ella.',
      ],
    },
  ],
  tips: [
    'Las preguntas de seguimiento están en el idioma de tu respuesta.',
  ],
  limits: [
    'Una grabación dura hasta 15 minutos, y una grabación subida ocupa hasta 5 MB. Una foto es JPEG, PNG, GIF o WebP, de hasta 5 MB.',
    'El modo entrevista y la conversión de una grabación en texto necesitan IA, y no se ofrecen cuando la **IA** de tu diario de memorias está **Desactivada**. Con **Solo mi propio modelo**, una grabación se convierte en texto en tu dispositivo en cuanto está ahí.',
  ],
};

export default article;
