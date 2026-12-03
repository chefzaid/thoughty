import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-google-keep',
  category: 'import-and-export',
  title: 'Importar las notas de Google Keep',
  summary: 'Trae tus notas de Keep desde Google Takeout, con sus etiquetas, sus listas de casillas y sus imágenes.',
  route: '/import-export?section=import',
  related: ['import-day-one', 'import-daily-notes', 'tags'],
  sections: [
    {
      heading: 'Importar desde Google Takeout',
      steps: [
        'En Google Takeout, exporta Keep. Obtienes un `.zip`.',
        'En el diario, elige el diario al que deben ir las notas, abre **Datos** › **Importar/Exportar** y pulsa **Importar**.',
        'En **Desde otra aplicación**, elige **Google Keep** y pulsa **Elegir una exportación**.',
        'Revisa lo que se encontró y pulsa **Empezar la importación**.',
      ],
    },
    {
      heading: 'Cómo se convierten las notas en entradas',
      paragraphs: [
        'Cada nota se convierte en una entrada Markdown privada del día y la hora en que la creaste. Su título sigue siendo su título, sus etiquetas de Keep se convierten en etiquetas, y su lista de casillas se convierte en una lista de tareas, así que los elementos pendientes aparecen entre tus tareas.',
        'Sus imágenes van al principio de la entrada, y sus grabaciones se adjuntan. Una nota archivada sigue archivada, y una fijada se fija mientras tu límite de entradas fijadas lo permita.',
      ],
    },
  ],
  tips: [
    'Volver a importar el mismo Takeout omite las notas ya importadas.',
  ],
  limits: [
    'Las notas de la papelera de Keep se dejan fuera y se cuentan, igual que las notas vacías o ilegibles.',
    'El color de la nota no se conserva, y las notas de voz `.3gp` de Keep no se pueden guardar.',
    'Un Takeout dividido en varios ZIP se importa de un ZIP en uno.',
  ],
};

export default article;
