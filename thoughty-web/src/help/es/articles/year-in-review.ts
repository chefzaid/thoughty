import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'year-in-review',
  category: 'stats-and-moods',
  title: 'El resumen de tu año',
  summary: 'Un año de escritura comparado con el anterior, con tus temas, momentos para releer y el estado de ánimo de tu año.',
  route: '/review',
  related: ['stats-overview', 'moods', 'on-this-day', 'email-choices'],
  sections: [
    {
      heading: 'Abrir tu resumen',
      steps: [
        'Abre **Análisis** › **Resumen del año**.',
        'Elige el **Año** y los **Diarios** que incluir.',
      ],
      paragraphs: [
        'Arriba: tus entradas, tus palabras y tus días de escritura, comparados con el año anterior cuando tiene entradas, y luego tu racha más larga, tus favoritas y tus fotos y archivos.',
      ],
      screenshot: {
        id: 'year-in-review',
        alt: 'La parte de arriba del resumen del año 2025: los menús Año y Diarios, y las entradas, las palabras, los días de escritura, la racha más larga, las favoritas y los archivos del año.',
        caption: 'Tu año en cifras. Elige otro año arriba.',
      },
    },
    {
      heading: 'Lo que viene después',
      steps: [
        '**Lo que llenó tus páginas**: tus etiquetas principales, y las **Nuevas este año**.',
        '**Momentos para releer**: tus primeras y últimas entradas del año, la más larga y tus favoritas. **Leer en el diario** abre una.',
        '**Mes a mes** y **Cuándo escribes**.',
        '**El estado de ánimo de tu año**: a partir de los estados de ánimo que anotaste. Sin ellos, **Leer el estado de ánimo de mi año** le pide a la IA que lea una muestra de tus entradas.',
      ],
    },
    {
      heading: 'Guardarlo o compartirlo',
      paragraphs: [
        'Tu resumen es privado. En **Compartir o guardar**, **Imprimir o guardar como PDF** lo imprime como un pequeño folleto. **Compartir un resumen** te deja editar un texto breve y publicarlo en el feed público como una entrada, con o sin tus temas principales.',
      ],
    },
  ],
  tips: [
    'Con el Seguimiento vital activado, una parte sobre el seguimiento vital del año sigue a los momentos para releer: tu puntuación vital y la de cada ámbito en el año, tu mejor mes y el más difícil, y lo que hiciste en cada registro. El modo tranquilo quita cuántos elementos tiene cada registro.',
    'Activa **Resumen del año por correo** en **Perfil** para recibir un resumen de tu año el 1 de enero.',
  ],
  limits: [
    'Leer el estado de ánimo con IA solo funciona mientras la IA está activada, y envía hasta cinco entradas por mes, sus primeros 600 caracteres.',
    'Compartir un resumen no se ofrece mientras el uso compartido público está en pausa.',
  ],
};

export default article;
