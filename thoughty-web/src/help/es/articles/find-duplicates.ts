import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'find-duplicates',
  category: 'ai',
  title: 'Encontrar duplicados y ordenar tus etiquetas con IA',
  summary: 'Deja que la IA detecte las entradas que dicen lo mismo y proponga un conjunto de etiquetas más reducido para tu diario. Tú decides cada cambio.',
  route: '/journal',
  related: ['tags', 'auto-tag', 'import-problems', 'recycle-bin', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Encontrar entradas duplicadas',
      steps: [
        'En **Escritura** › **Diario**, elige un diario o **Todos los diarios** y pulsa **Buscar duplicados** en las herramientas del diario.',
        'La IA compara tus 40 entradas más recientes y muestra los pares que repiten el mismo tema y la misma conclusión, cada uno con su grado de confianza y el porqué.',
        'Pulsa **Abrir la entrada** para leer una en el diario, o **Eliminar la entrada duplicada** para mandarla a la papelera, con **Deshacer** durante 10 segundos.',
      ],
      screenshot: {
        id: 'duplicates-dialog',
        alt: 'La ventana Entradas parecidas: 6 de 6 entradas analizadas, un par con un 91 % de confianza y el motivo de que las dos preparan el mismo viaje a la costa, y luego las dos entradas del 12 y del 6 de mayo, cada una con sus botones de abrir y eliminar.',
        caption: 'Un probable duplicado, con el motivo que da la IA.',
      },
      paragraphs: [
        'Solo aparecen las coincidencias de las que la IA está segura. Cuando no hay ninguna, dice **No se encontró ningún duplicado con suficiente seguridad.**',
      ],
    },
    {
      heading: 'Ordenar tus etiquetas',
      steps: [
        'Abre **Datos** › **Etiquetas** y pulsa **Organizar las etiquetas del diario**.',
        'La IA lee tus 300 entradas más recientes y propone para ellas hasta 12 etiquetas, hasta tres por entrada, en **Etiquetas propuestas**.',
        'Elige el **Modo de actualización de etiquetas**: **Reemplazar las etiquetas** cambia las etiquetas de cada entrada por las sugeridas, **Añadir etiquetas** conserva sus etiquetas y las añade.',
        'Para cada entrada, compara sus **Etiquetas actuales** con las **Etiquetas sugeridas**, marca las entradas que cambiar (o **Seleccionar todo**) y pulsa **Aplicar los cambios seleccionados**.',
      ],
      paragraphs: [
        'No cambia nada hasta que aplicas, y solo en las entradas que marcaste.',
      ],
    },
  ],
  tips: [
    'Elige antes un diario para comparar solo sus entradas: con **Todos los diarios**, se comparan las 40 más recientes de todos tus diarios.',
    'Los duplicados de una importación es mejor dejarlos fuera desde el principio: deja marcada **Omitir las entradas duplicadas** en la vista previa de la importación.',
  ],
  limits: [
    'Las dos usan IA, así que solo aparecen mientras la IA está activada. Los diarios cuya **IA** está **Desactivada**, en **Preguntar cada vez** o en **Solo mi propio modelo** se dejan fuera.',
    'Eliminar un duplicado es como cualquier eliminación: la entrada espera 30 días en la papelera.',
  ],
};

export default article;
