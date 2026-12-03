import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-preview',
  category: 'books-and-memoir',
  title: 'Ver un libro antes de descargarlo',
  summary: 'Revisa los capítulos en un momento, o pasa las páginas del libro tal como se imprimirá.',
  route: '/import-export?section=book',
  related: ['make-a-book', 'book-versions', 'print-entries'],
  sections: [
    {
      heading: 'Revisar los capítulos',
      paragraphs: [
        '**Vista previa de los capítulos** muestra el **Esquema del libro**: cuántos capítulos y entradas tiene el libro, y cada capítulo con sus entradas. No usa IA, así que puedes probar otras opciones de capítulos libremente.',
      ],
    },
    {
      heading: 'Pasar las páginas',
      steps: [
        'Pulsa **Vista previa del libro**. El libro se crea con tus ajustes y se abre página a página.',
        'Pasa las páginas con **Página anterior** y **Página siguiente**, o salta a la portadilla, a un capítulo o al índice desde **Ir a**.',
        'Acerca y aleja, o pulsa **Ajustar la página**.',
        '**Descargar el PDF** guarda el libro tal como se ve. **Cerrar** te devuelve a tus ajustes.',
      ],
      screenshot: {
        id: 'book-preview',
        alt: 'La ventana Vista previa del libro en la página 3, el primer capítulo, con los botones de página, la lista Ir a, los botones de zoom, Descargar el PDF y Cerrar.',
        caption: 'La vista previa muestra el PDF tal como se descarga.',
      },
    },
  ],
  tips: [
    'Con el teclado: las flechas o Re Pág y Av Pág pasan las páginas, Inicio y Fin van a la primera y a la última página, `+` y `-` hacen zoom, y `0` ajusta la página.',
  ],
  limits: [
    'La vista previa siempre muestra la edición en PDF, sea cual sea el formato que elegiste.',
    'Con la prosa de IA activada, la vista previa escribe el libro con IA y usa tokens de IA. Descargar después el mismo libro lo reutiliza en lugar de volver a escribirlo.',
  ],
};

export default article;
