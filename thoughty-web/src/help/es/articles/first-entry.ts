import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'first-entry',
  category: 'getting-started',
  title: 'Escribe tu primera entrada',
  summary: 'Escribe unas líneas en el diario, añade una etiqueta y guarda.',
  route: '/journal',
  related: ['composer', 'diaries', 'tags', 'templates'],
  sections: [
    {
      heading: 'Escribir y guardar',
      steps: [
        'Abre **Escritura** › **Diario**. La caja de escritura, el editor, está en la parte de arriba de la página.',
        'Haz clic en **¿Qué tienes en mente?** y escribe.',
        'En el campo **etiquetas...**, escribe una palabra sobre el tema de la entrada y pulsa `Intro`.',
        'Pulsa **Guardar**.',
      ],
      paragraphs: [
        'Tu entrada aparece en la lista de abajo, bajo la fecha de hoy.',
      ],
      screenshot: {
        id: 'first-entry-composer',
        alt: 'El editor con una entrada corta sobre un paseo, el título Paseo de la tarde, la etiqueta paseos y el botón Guardar.',
        caption: 'Una primera entrada, lista para guardar.',
      },
    },
    {
      heading: 'Lo que se rellena por ti',
      paragraphs: [
        'La fecha es la de hoy. Cámbiala en el campo de fecha para escribir sobre otro día.',
        'La entrada va al diario seleccionado en las pestañas de encima del editor. Con **Todos los diarios** seleccionado, va a tu diario predeterminado.',
        'Una entrada nueva es privada: solo tú puedes leerla, salvo que la visibilidad predeterminada del diario diga otra cosa.',
      ],
    },
    {
      heading: 'Añadir más si quieres',
      paragraphs: [
        'Todo esto es opcional: un **Título (opcional)**, una hora del día, un estado de ánimo de **Muy bajo** a **Muy bueno** y algunas emociones. El artículo sobre el editor explica cada uno.',
      ],
    },
  ],
  tips: [
    'Pulsa `Ctrl+N` desde el diario para ir directamente a una entrada nueva.',
    'Lo que escribes se guarda como borrador mientras escribes, así que puedes cerrar la página y seguir más tarde.',
  ],
  limits: [
    'Una entrada necesita al menos una etiqueta, salvo que el etiquetado automático esté activado (**Perfil** › **Configuración de la IA** › **Límite de etiquetas automáticas** por encima de 0).',
  ],
};

export default article;
