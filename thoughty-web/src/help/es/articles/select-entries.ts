import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'select-entries',
  category: 'writing',
  title: 'Trabajar con muchas entradas a la vez',
  summary: 'Selecciona entradas en el diario y elimínalas, archívalas, etiquétalas, muévelas, compártelas o reformúlalas juntas, o haz un libro con ellas.',
  route: '/journal',
  related: ['entry-actions', 'recycle-bin', 'move-to-diary', 'also-in-other-diaries', 'entry-visibility', 'book-sources', 'rephrase'],
  sections: [
    {
      heading: 'Seleccionar entradas',
      steps: [
        'En **Escritura** › **Diario**, pulsa **Seleccionar** encima de la lista. Aparece una casilla en cada entrada.',
        'Marca las entradas que quieras, o **Seleccionar todo** para las entradas cargadas hasta ahora (cuando coinciden más, dice cuántas selecciona de cuántas).',
        'Aparece una barra con lo que puedes hacer con ellas, y cuántas hay seleccionadas.',
      ],
      paragraphs: [
        'Elige antes el diario, la búsqueda y los filtros para acotar la lista, como una etiqueta o un mes. **Borrar** las desmarca todas, y **Cancelar la selección** sale.',
      ],
      screenshot: {
        id: 'bulk-bar',
        alt: 'La barra de acciones en bloque que dice 2 seleccionadas, con Eliminar, Hacer públicas, Hacer privadas, Archivar, Desarchivar, Crear un libro, Compartir con personas seleccionadas, Reformular, Añadir etiquetas, Mover a un diario, También en… y Borrar, sobre el diario y su entrada marcada Paseo junto al río.',
        caption: 'Dos entradas seleccionadas, y lo que puedes hacer con ellas.',
      },
    },
    {
      heading: 'Lo que puedes hacer',
      steps: [
        '**Eliminar** las manda a la papelera, con **Deshacer** durante 10 segundos.',
        '**Hacer públicas** o **Hacer privadas** cambia quién las lee; **Compartir con personas seleccionadas** las comparte todas con las mismas personas.',
        '**Archivar** y **Desarchivar** las ocultan del diario o las devuelven.',
        '**Añadir etiquetas** añade las etiquetas que elijas a cada una, y conserva las que ya tienen.',
        '**Mover a un diario** las pone en otro diario, y **También en…** las muestra también en otros diarios, o las quita de ellos.',
        '**Reformular** las reescribe con IA, y **Crear un libro** abre el conversor de libros con ellas.',
      ],
    },
  ],
  tips: [
    'Hacer públicas unas entradas revisa primero las personas que nombran, como con una sola entrada.',
    'Un aviso indica cuándo no se pudo hacer una acción en bloque, y una reformulación en bloque cuenta las entradas cambiadas, las que se quedaron como estaban y las que no se reformularon.',
  ],
  limits: [
    'Una acción en bloque solo cambia tus propias entradas: las entradas de otro miembro de un diario compartido se quedan como están, y las cápsulas del tiempo selladas conservan sus etiquetas, su diario y su privacidad.',
    'Una entrada tiene hasta 20 etiquetas: **Añadir etiquetas** se detiene ahí.',
    '**Hacer públicas**, **Reformular** y **Crear un libro** no se ofrecen mientras el uso compartido público, la IA o el conversor de libros están desactivados, y **Hacer públicas** no se ofrece mientras **Compartir en el feed público** está desactivado.',
  ],
};

export default article;
