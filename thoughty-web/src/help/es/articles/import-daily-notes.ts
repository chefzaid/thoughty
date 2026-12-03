import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-daily-notes',
  category: 'import-and-export',
  title: 'Importar las notas diarias de Obsidian o Logseq',
  summary: 'Convierte una carpeta de notas diarias en entradas con fecha, con sus etiquetas, sus enlaces a otros días y sus imágenes.',
  route: '/import-export?section=import',
  related: ['import-day-one', 'import-google-keep', 'export-entries', 'markdown'],
  sections: [
    {
      heading: 'Importar tus notas',
      steps: [
        'Comprime tus notas diarias en un ZIP: la carpeta de notas diarias de un vault de Obsidian, o la carpeta `journals` de un grafo de Logseq. También sirve el vault o el grafo entero.',
        'En el diario, elige el diario al que deben ir las notas, abre **Datos** › **Importar/Exportar** y pulsa **Importar**.',
        'En **Desde otra aplicación**, elige **Notas diarias (Obsidian, Logseq)** y pulsa **Elegir una exportación**.',
        'Revisa cuántas notas se encontraron y cuántas se dejan fuera, y pulsa **Empezar la importación**.',
      ],
    },
    {
      heading: 'Cómo se convierten las notas en entradas',
      paragraphs: [
        'Cada nota con el nombre de su día, como `2024-03-14.md` o `2024_03_14.md`, se convierte en una entrada Markdown privada de ese día. Sus etiquetas vienen de su encabezado (front matter), del `tags::` de Logseq y de las `#etiquetas` de su texto.',
        'Un enlace a otro día, como `[[2024-03-13]]`, se convierte en un enlace a la entrada de ese día. Los demás enlaces conservan su texto. Las imágenes que muestra la nota se quedan donde están; las grabaciones, los videos y los PDF se adjuntan.',
      ],
    },
  ],
  tips: [
    'Las carpetas ocultas como `.obsidian` y `.trash` se ignoran.',
    'Volver a importar el mismo ZIP omite las notas ya importadas.',
  ],
  limits: [
    'Las notas cuyo nombre no es un día real, las notas vacías y las de más de 5 MB se dejan fuera y se cuentan.',
    'Un archivo de más de 50 000 archivos o de 200 MB de notas es demasiado grande: comprime solo la carpeta de notas diarias, o divídela.',
  ],
};

export default article;
