import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'templates',
  category: 'writing',
  title: 'Empezar con una plantilla o una tarjeta de preguntas',
  summary: 'Llena el editor con las preguntas de una plantilla, guarda las tuyas, dale a un diario su plantilla o saca una pregunta sobre la que escribir.',
  route: '/journal',
  related: ['composer', 'first-entry', 'diaries', 'get-inspired', 'time-capsules', 'link-entries'],
  sections: [
    {
      heading: 'Usar una plantilla',
      steps: [
        'En el editor, abre **Elige una plantilla** y escoge una, como **Diario de gratitud** o **Repaso semanal**.',
        'Sus preguntas, etiquetas y formato llenan el editor. Escribe debajo de cada pregunta y pulsa **Guardar**.',
      ],
      paragraphs: [
        'Thoughty tiene trece plantillas propias, desde una reflexión diaria o una nota para decidir algo hasta un registro de sueños o una **Carta a mi yo del futuro**, escritas en tu idioma. Una vez en el editor, las palabras son tuyas y puedes cambiarlas.',
      ],
    },
    {
      heading: 'Guardar las tuyas',
      steps: [
        'Escribe el borrador que quieres reutilizar: su texto, etiquetas, visibilidad y formato.',
        'Pulsa **Guardar la plantilla**, dale un **Nombre de la plantilla** (hasta 100 caracteres) y confirma.',
        'Ahora aparece en **Elige una plantilla**. Para quitar una de las tuyas, elígela ahí y pulsa **Eliminar la plantilla**.',
      ],
    },
    {
      heading: 'Darle a un diario su plantilla',
      steps: [
        'Abre **Datos** › **Gestionar diarios** y pulsa **Editar** en el diario, o crea uno nuevo.',
        'Elige su **Plantilla predeterminada**, o **Sin plantilla**, y guarda.',
      ],
      paragraphs: [
        'Al elegir ese diario en las pestañas, un editor vacío empieza con su plantilla, con una línea discreta que lo indica, y lo mismo cada nueva entrada después de guardar. La plantilla solo entra en un editor vacío: nunca reemplaza lo que escribiste, y un editor que vaciaste se queda vacío.',
      ],
    },
    {
      heading: 'Sacar una tarjeta de preguntas',
      steps: [
        'En el editor, pulsa **Sacar una tarjeta**. Aparece una pregunta corta escrita a mano.',
        'Elige un **Tema** si quieres (gratitud, decisiones, personas, lugares o pequeñas alegrías), o deja **Todos los temas**.',
        'Pulsa **Escribir sobre esto** para poner la pregunta en tu entrada, o **Sacar otra tarjeta**.',
      ],
      screenshot: {
        id: 'prompt-card',
        alt: 'El panel Tarjetas de preguntas sobre el editor, con una tarjeta, el menú de temas en Todos los temas, las tarjetas que quedan antes de barajar el mazo, y los botones Escribir sobre esto y Sacar otra tarjeta.',
        caption: 'Una tarjeta del mazo, lista para escribir sobre ella.',
      },
      paragraphs: [
        'Ninguna tarjeta vuelve a salir hasta que hayas sacado todas las de su mazo, y el mazo te sigue a tus otros dispositivos.',
      ],
    },
  ],
  tips: [
    '**Carta a mi yo del futuro** también marca **Sellar como cápsula del tiempo**, con un año de plazo.',
    'La página de bienvenida te ofrece una primera plantilla al empezar y la convierte en la plantilla de tu diario predeterminado.',
  ],
  limits: [
    'Las tarjetas de preguntas no necesitan IA y no envían nada más que qué tarjetas sacaste. **Inspírate**, a su lado, le pide una pregunta a la IA.',
    'Una plantilla que guardaste se queda exactamente como la escribiste; las plantillas propias de Thoughty siguen el idioma de la aplicación.',
  ],
};

export default article;
