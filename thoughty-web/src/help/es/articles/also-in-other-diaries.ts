import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'also-in-other-diaries',
  category: 'diaries-and-tags',
  title: 'Mostrar una entrada en varios diarios',
  summary: 'Ten una misma entrada en Viajes y en Familia a la vez con También en…, sin copiarla.',
  route: '/journal',
  related: ['diaries', 'move-to-diary', 'shared-diaries'],
  sections: [
    {
      heading: 'Mostrar una entrada en otros diarios',
      steps: [
        'En la entrada, pulsa **Más acciones** y luego **También en…**.',
        'La ventana nombra el diario en el que se escribió la entrada, su diario de origen. Marca los otros diarios en los que mostrarla.',
        'Pulsa **Guardar**.',
      ],
      paragraphs: [
        'La entrada aparece ahora en el diario, las estadísticas, el objetivo de escritura, los libros y las exportaciones de cada diario, y una sola vez en **Todos los diarios**. Sigue siendo una sola entrada: un texto, un historial, un conjunto de archivos. Su tarjeta muestra sus otros diarios en **También en**.',
        'Su diario de origen decide por ella en todas partes: quién la lee, la IA, el bloqueo con PIN y el uso compartido siguen siendo los del diario de origen.',
      ],
      screenshot: {
        id: 'also-in-dialog',
        alt: 'La ventana Mostrar también esta entrada en: la entrada se escribió en Viajes, con un enlace a cómo funciona una entrada en varios diarios; Huerto está marcado e indicado como compartido, y una nota dice que todos los miembros de Huerto verán la entrada.',
        caption: 'Marca los diarios; uno compartido dice primero quién verá la entrada.',
      },
    },
    {
      heading: 'Al escribir, o para muchas entradas',
      steps: [
        'En el editor, pulsa **También en…** antes de **Guardar**: la nueva entrada se guarda en el diario que se muestra y en los que marques.',
        'Para entradas ya escritas, pulsa **Seleccionar** encima del diario, márcalas y elige **También en…** en la barra. Elige un diario y pulsa **Añadir a este diario** o **Quitar de este diario**.',
      ],
    },
    {
      heading: 'Diarios compartidos',
      paragraphs: [
        'Al marcar un diario compartido, se avisa, antes de guardar nada, de que todos sus miembros verán la entrada. La leen allí con tu nombre, pero solo tú la cambias: no pueden editarla, eliminarla ni archivarla, y nunca ven el diario en el que se escribió.',
        'Si sales de un diario compartido, tus entradas que se mostraban allí también salen y se quedan en sus propios diarios.',
      ],
    },
    {
      heading: 'Eliminar un diario',
      paragraphs: [
        '**Eliminar el diario** cuenta primero tus entradas del diario y luego pregunta qué pasa con ellas; cada opción dice a cuántas entradas afecta. Solo se hacen las preguntas que corresponden.',
        'Entradas que solo están en ese diario: moverlas a tu diario predeterminado o eliminarlas, a la papelera.',
        'Entradas que también están en otros diarios: quitarlas solo de este diario, para que se queden en sus otros diarios, o eliminarlas en todas partes, a la papelera.',
        'Cada pregunta empieza en la opción que no pierde nada (mover, y quitar solo de este diario), así que pulsar **Eliminar** directamente conserva todas las entradas. Las entradas mandadas a la papelera vuelven a tu diario predeterminado al restaurarlas.',
      ],
      screenshot: {
        id: 'also-in-delete-diary',
        alt: 'La ventana Eliminar el diario de Viajes: una pregunta para las entradas que solo están en Viajes, moverlas al diario predeterminado o eliminarlas, y otra para la entrada que también está en otros diarios, quitarla solo de Viajes o eliminarla en todas partes; la primera opción de cada una está seleccionada.',
        caption: 'Elige qué pasa con cada tipo de entrada; las opciones seleccionadas las conservan todas.',
      },
    },
    {
      heading: 'Exportar e importar de nuevo',
      paragraphs: [
        'Una exportación indica todos los diarios en los que está una entrada. Al importar cualquier exportación de Thoughty (JSON, Markdown, texto, CSV o el archivo Markdown), cada entrada vuelve a mostrarse en sus otros diarios: se buscan por nombre entre tus diarios y luego entre los diarios compartidos contigo, y se crea un diario privado para un nombre que no tienes.',
        'El resumen de la importación dice cuántos de esos vínculos se recuperaron, cuántos se dejaron fuera (el diario en el que se importa la entrada, un diario bloqueado, el de tus memorias, un diario en el que no puedes escribir, o a partir de 10) y qué diarios creó.',
      ],
    },
  ],
  tips: [
    'Mover una entrada cambia su diario de origen. Sus otros diarios se mantienen, salvo que se mueva a uno de ellos.',
    'Eliminar una entrada la manda a la papelera desde todos sus diarios a la vez; restaurarla la devuelve a todos ellos.',
  ],
  limits: [
    'Un diario bloqueado va por su cuenta: sus entradas no aparecen en ningún otro diario, y no muestra ninguna entrada escrita en otro.',
    'Una entrada bloqueada o sellada no se puede mostrar en un diario compartido, y el diario de tus memorias solo contiene las entradas de las memorias.',
    'Una entrada puede estar como máximo en otros 10 diarios.',
  ],
};

export default article;
