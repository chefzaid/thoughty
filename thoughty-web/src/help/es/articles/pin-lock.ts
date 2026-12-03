import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'pin-lock',
  category: 'privacy-and-account',
  title: 'Bloquear un diario o una entrada con un PIN',
  summary: 'Oculta un diario entero o una sola entrada tras un PIN de 4 cifras, y quita el desenfoque solo cuando lo escribes.',
  route: '/profile',
  related: ['privacy-blur', 'diaries', 'what-is-encrypted', 'entry-visibility'],
  sections: [
    {
      heading: 'Elegir tu PIN',
      steps: [
        'Abre **Perfil** y busca **Bloqueo con PIN** en la sección **Privacidad**.',
        'Escribe 4 cifras en **PIN nuevo** y otra vez en **Vuelve a escribir el PIN**.',
        'Pulsa **Guardar el PIN**. Un mismo PIN desbloquea todo lo que bloqueas.',
      ],
    },
    {
      heading: 'Bloquear un diario o una entrada',
      steps: [
        'Para un diario: en **Gestionar diarios**, pulsa el botón del candado a su lado.',
        'Para una entrada: abre **Más acciones** en ella y elige **Bloquear con PIN**.',
        'Confírmalo con **Bloquear**. Las entradas públicas se vuelven privadas, y sus enlaces para compartir dejan de abrirse mientras están bloqueadas.',
      ],
      paragraphs: [
        'Una entrada bloqueada aparece como una tarjeta con su título y barras grises en lugar del texto: las palabras ni siquiera se envían a tu navegador.',
      ],
      screenshot: {
        id: 'locked-entry',
        alt: 'Una entrada bloqueada en el diario: un candado, el título Paseo junto al río, Bloqueada con tu PIN, barras grises en lugar del texto, y el botón Quitar el desenfoque con el PIN.',
        caption: 'Una entrada bloqueada, hasta que escribas tu PIN.',
      },
    },
    {
      heading: 'Leer tus entradas bloqueadas',
      paragraphs: [
        'Pulsa **Quitar el desenfoque con el PIN** en una entrada bloqueada, o muestra el texto desenfocado con el botón del ojo del menú (o `Ctrl+Shift+E`). Escribe tu PIN y pulsa **Quitar el desenfoque**. Todo lo que bloqueaste se muestra hasta que pasan 15 minutos sin que hagas nada, vuelves a desenfocar el texto, cierras o recargas la pestaña, o cierras sesión.',
        'Hasta entonces, las entradas bloqueadas quedan fuera de la búsqueda, los Momentos destacados, el lector, las etiquetas, las Estadísticas, el resumen del año, los libros, las exportaciones y las funciones de IA, y ningún correo ni sincronización en la nube las incluye nunca.',
      ],
    },
  ],
  tips: [
    'Una entrada de un diario bloqueado dice **Bloqueada con su diario** en su menú.',
    'Cambia el PIN con **Cambiar el PIN** y tu **PIN actual**. ¿Lo olvidaste? Pulsa **¿Olvidaste tu PIN?** y usa la **Contraseña de la cuenta** (y el **Código del correo** cuando la autenticación en dos pasos está activada).',
  ],
  limits: [
    'Un bloqueo con PIN oculta entradas en tu cuenta; no es cifrado. El texto se queda en el servidor tal como estaba.',
    'Después de un PIN incorrecto, Thoughty dice cuántos intentos quedan. El quinto incorrecto seguido bloquea los intentos durante un minuto, y cada uno más dobla la espera, hasta un día.',
    '**Quitar el PIN** quita con él todos los bloqueos.',
    'La descarga de tus datos también incluye las entradas bloqueadas, y pide antes el PIN.',
  ],
};

export default article;
