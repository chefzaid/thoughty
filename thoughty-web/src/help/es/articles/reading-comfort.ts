import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reading-comfort',
  category: 'privacy-and-account',
  title: 'Hacer tus entradas más fáciles de leer',
  summary: 'Elige la letra, su tamaño y su color, el espacio entre líneas y entre letras, el alto contraste y la voz que lee en voz alta.',
  route: '/profile',
  related: ['language-and-theme', 'entry-actions', 'focus-mode', 'read-like-a-book', 'your-profile'],
  sections: [
    {
      heading: 'Letra y espaciado',
      steps: [
        'Abre **Perfil** › **Apariencia**.',
        'Elige un **Estilo de letra**: **Del sistema**, **Serifa clásica**, **Sin serifa moderna**, **Monoespaciada** o **Fácil de leer (Atkinson Hyperlegible)**, una tipografía pensada para distinguir las letras parecidas.',
        'Ajusta el **Tamaño de letra** con su control deslizante, y un **Color de letra** si quieres.',
        'Da más aire a tus entradas con el **Interlineado** (**Normal**, **Amplio**, **Muy amplio**) y el **Espaciado entre letras** (**Normal**, **Amplio**, **Muy amplio**).',
        'Revisa la **Vista previa** que hay debajo y pulsa **Guardar los cambios**.',
      ],
      screenshot: {
        id: 'reading-comfort',
        alt: 'La sección Apariencia con Fácil de leer (Atkinson Hyperlegible) elegido como estilo de letra, el control del tamaño de letra, un interlineado Amplio y un espaciado entre letras Amplio, el color de letra y la Vista previa de una entrada de ejemplo con esos ajustes.',
        caption: 'La vista previa muestra tus elecciones juntas antes de guardar.',
      },
      paragraphs: [
        'La letra se aplica a toda la aplicación. El espaciado se aplica dondequiera que se leen o se escriben entradas: el editor y la edición de entradas, el diario, el modo concentración, el lector y la impresión.',
      ],
    },
    {
      heading: 'Alto contraste',
      paragraphs: [
        'Activa **Alto contraste** en la misma sección para tener contornos y contraste más marcados en toda la aplicación, y pulsa **Guardar los cambios**.',
      ],
    },
    {
      heading: 'Leer en voz alta',
      paragraphs: [
        '**Escuchar** en una entrada la lee con la voz de tu navegador. Elige la **Voz para leer en voz alta** y pruébala con **Probar la voz**, y activa o desactiva **Leer las fechas en voz alta** para oír primero la fecha de cada entrada.',
      ],
    },
  ],
  tips: [
    'Tus ajustes te siguen a todos tus dispositivos.',
    'El tema y el idioma están en la misma sección: consulta Elegir el idioma y el tema.',
  ],
  limits: [
    'El espaciado **Normal** deja cada vista como estaba: el lector y el modo concentración ya tienen líneas más espaciadas.',
    'Las voces disponibles dependen de tu navegador y de tu sistema.',
  ],
};

export default article;
