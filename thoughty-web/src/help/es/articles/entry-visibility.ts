import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-visibility',
  category: 'sharing-and-social',
  title: 'Elegir quién lee una entrada',
  summary: 'Cada entrada es privada, pública o compartida con personas seleccionadas. Cámbialo mientras escribes, en la entrada o en muchas entradas a la vez.',
  route: '/journal',
  related: ['share-with-selected-people', 'the-feed', 'private-share-links', 'share-as-image', 'diaries', 'sharing-paused', 'pin-lock'],
  sections: [
    {
      heading: 'Privada, pública o personas seleccionadas',
      paragraphs: [
        '**Privado**: solo la lees tú. Así empiezan todas las entradas, salvo que elijas otra cosa.',
        '**Público**: aparece en **Social** › **Feed**, donde los escritores con sesión iniciada pueden leerla, darle me gusta, comentarla y guardarla. Las personas sin sesión iniciada nunca la ven.',
        '**Personas seleccionadas**: solo la leen, en su feed, los seguidores aprobados que elijas.',
      ],
    },
    {
      heading: 'Cambiarlo',
      steps: [
        'En el editor o en la edición de la entrada, pulsa el botón del candado para cambiar entre **Privado** y **Público**: muestra un candado mientras la entrada es privada, y se convierte en un globo verde cuando es pública.',
        'Para compartirla solo con unas pocas personas, pulsa el botón con dos personas que hay al lado, **Compartir con personas seleccionadas**.',
        'En una entrada guardada, pulsa el mismo botón en su tarjeta. Pulsado en una entrada pública, vuelve a hacerla privada.',
        'Para cambiar varias entradas, selecciónalas en el diario y usa **Hacer públicas** o **Hacer privadas** en la barra que aparece.',
      ],
    },
    {
      heading: 'Antes de que una entrada se haga pública',
      paragraphs: [
        'Si la entrada nombra a personas, con una mención `@` o un nombre de tu página Personas, una ventana las muestra antes. Elige para cada una sus iniciales o una palabra como «una amiga», y pulsa **Reemplazar** para cambiar las palabras sin compartir nada todavía, o **Compartir de todos modos** para compartirla tal como está escrita. La comprobación se hace en tu navegador; no se envía nada sobre ella.',
      ],
    },
  ],
  tips: [
    'La **Visibilidad predeterminada** de un diario, en **Gestionar diarios**, puede hacer que sus nuevas entradas empiecen siendo públicas. La opción de cada entrada siempre prevalece.',
    'Un chat con la IA que compartiste bajo una entrada tiene los mismos lectores que la entrada: hacer privada la entrada oculta el chat en el acto, y volver a compartirla lo trae de vuelta.',
  ],
  limits: [
    'Una cápsula del tiempo y una entrada bloqueada con tu PIN se quedan privadas.',
    'Tu servidor puede pausar el uso compartido. Las nuevas entradas se guardan entonces como privadas y no se puede hacer pública ninguna, mientras que las entradas que ya son públicas siguen siéndolo.',
    'Los estados de ánimo y las emociones nunca se muestran en el feed, y un lugar nunca se comparte.',
    'Mientras **Compartir en el feed público** está desactivado en **Perfil**, no se puede hacer pública ninguna entrada. Compartir con personas seleccionadas sigue funcionando.',
  ],
};

export default article;
