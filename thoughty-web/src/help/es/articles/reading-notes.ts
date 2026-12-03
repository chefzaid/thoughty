import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reading-notes',
  category: 'import-and-export',
  title: 'Tomar notas de un libro que lees',
  summary: 'Lee un libro en PDF o EPUB en Thoughty, anota los pasajes que te dicen algo y guárdalos como entradas.',
  route: '/import-export?section=import',
  related: ['import-files', 'make-a-book', 'markdown'],
  sections: [
    {
      heading: 'Leer y tomar notas',
      steps: [
        'En el diario, elige el diario al que deben ir las notas, abre **Datos** › **Importar/Exportar** y pulsa **Importar**.',
        'En **Notas de lectura**, pulsa **Abrir un libro (PDF o EPUB)**.',
        'Lee página a página, o capítulo a capítulo en un EPUB, con **Página anterior**, **Página siguiente** e **Ir a**.',
        'Selecciona un pasaje y pulsa **Añadir una nota sobre el pasaje seleccionado**. Escribe tu nota y pulsa **Guardar la nota**.',
      ],
    },
    {
      heading: 'Guardar las notas en tu diario',
      paragraphs: [
        'Tus notas aparecen junto al libro, en su orden. Pulsa el botón de guardar que hay debajo: cada nota se convierte en una entrada Markdown privada, con el título del libro, del día en que la tomaste, con el pasaje como cita, tu nota y la página o el capítulo.',
        'Las notas todavía sin guardar se quedan en este navegador, en **Notas todavía sin guardar en tu diario**, hasta que las guardes o las descartes. Vuelven cuando abres otra vez el mismo libro.',
      ],
    },
  ],
  tips: [
    'Puedes dejar el pasaje vacío para una nota sobre toda la página.',
  ],
  limits: [
    'El libro se lee en tu dispositivo y nunca se envía a Thoughty; solo se envían las notas que guardas.',
    'Un libro puede ocupar hasta 100 MB. Los libros protegidos contra copia (DRM), protegidos con contraseña o formados por imágenes escaneadas no se pueden leer.',
    'Las notas sin guardar se borran de este navegador al cerrar sesión.',
  ],
};

export default article;
