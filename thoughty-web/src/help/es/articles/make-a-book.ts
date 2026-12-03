import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'make-a-book',
  category: 'books-and-memoir',
  title: 'Convertir tus entradas en un libro',
  summary: 'Crea un libro en PDF, EPUB, HTML o Markdown a partir de un diario, con capítulos, portada, páginas propias y prosa de IA opcional.',
  route: '/import-export?section=book',
  related: ['book-preview', 'book-versions', 'book-sources', 'life-eras', 'feature-turned-off', 'shared-diaries'],
  sections: [
    {
      heading: 'Empezar un libro',
      steps: [
        'En el diario, elige el diario en las pestañas, o **Todos los diarios**.',
        'Abre **Datos** › **Importar/Exportar** y pulsa **Libro**.',
        'En **Entradas de**, deja el diario, o elige una búsqueda guardada o las entradas que hayas elegido.',
        'Dale un **Título** y un **Autor**, o déjalos vacíos para usar el nombre del diario y tu nombre de usuario.',
      ],
      screenshot: {
        id: 'book-converter',
        alt: 'La parte de arriba de la sección Libro: su descripción, Entradas de en Este diario (Huerto), el Título Un año en el huerto y un campo Autor vacío.',
        caption: 'Un libro a partir del diario Huerto, con su título.',
      },
    },
    {
      heading: 'Elegir los capítulos y las opciones',
      steps: [
        'Elige el **Formato del libro**: PDF, EPUB, HTML o Markdown.',
        'Elige el **Tipo de capítulos**: **Por etiqueta**, **Por año**, **Por mes**, **Etapas de la vida** o **Un solo capítulo**, y el **Orden de los capítulos**.',
        'Para los capítulos por etiqueta, elige adónde van las **Entradas con varias etiquetas**, y si quieres **Añadir un capítulo para las entradas sin etiqueta**.',
        'Marca las opciones que quieras: las fechas de las entradas, los lugares, un índice, las imágenes adjuntas.',
      ],
      screenshot: {
        id: 'book-options',
        alt: 'Las opciones del libro: Formato del libro PDF, Tipo de capítulos Por etiqueta, Orden de los capítulos Alfabético, Entradas con varias etiquetas, Modo de tejido con IA Fiel a las entradas, las casillas de opciones y los botones Vista previa de los capítulos, Vista previa del libro, Descargar el libro y Guardar la primera versión.',
        caption: 'El formato, los capítulos y las opciones, y luego los botones para ver, descargar y guardar el libro.',
      },
    },
    {
      heading: 'Dejar que la IA escriba los capítulos, o no',
      paragraphs: [
        'Con **Tejer los pensamientos en una prosa fluida con IA**, las entradas de cada capítulo se convierten en una prosa fluida en primera persona. En el **Modo de tejido con IA**, **Fiel a las entradas** no añade nada que no esté en tus entradas; **Transiciones creativas** puede añadir transiciones ligeras, pero nunca inventa hechos. **Añadir introducciones y resúmenes de capítulo con IA** añade una breve apertura y un breve cierre a cada capítulo.',
        'Sin IA, cada capítulo muestra sus entradas por orden de fecha, tal como las escribiste.',
      ],
    },
    {
      heading: 'Portada, páginas y aspecto',
      steps: [
        'En **Portada**, elige un **Tema de color de la portada** y, si quieres, una imagen de portada (PNG o JPEG, hasta 2 MB).',
        'En **Interior**, elige **Estándar**, **Elegante** o **Letra grande** para la tipografía, los márgenes y las fotos.',
        'En **Páginas del libro**, añade una **Dedicatoria** y un **Epígrafe** si quieres, y marca **Terminar con una página «Sobre este libro»** para una última página con las fechas, el número de entradas y el día en que se creó el libro.',
        'Pulsa **Descargar el libro**, o **Subir el libro** para enviarlo a un servicio en la nube conectado.',
      ],
    },
  ],
  tips: [
    'El libro de un diario compartido que te pertenece reúne todas las entradas de los miembros que puedes leer, cada una con el nombre de quien la escribió, sin prosa ni introducciones de IA; el libro que hace un coautor reúne sus propias entradas.',
    'Las palabras propias del libro (los títulos de los capítulos, las fechas, el índice) se escriben en tu idioma.',
    'Las imágenes colocadas en el texto de una entrada se quedan donde están, con su descripción como pie de foto.',
  ],
  limits: [
    'Las cápsulas del tiempo selladas y la papelera nunca entran en un libro. Un libro del diario deja fuera las entradas archivadas.',
    'Las imágenes se incluyen hasta 5 MB cada una y 25 MB por libro. Un video se muestra con un fotograma fijo, nunca se reproduce.',
    'La prosa de IA no se ofrece para las entradas de un diario cuya **IA** lo deja fuera, ni cuando la IA está desactivada en tu servidor.',
    'El servidor puede desactivar el conversor de libros. La sección Libro lo indica entonces, y tus versiones guardadas se conservan.',
  ],
};

export default article;
