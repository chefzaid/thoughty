import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'error-messages',
  category: 'troubleshooting',
  title: 'Qué significa un mensaje de error',
  summary: 'Los mensajes que muestra Thoughty cuando algo sale mal, qué significa cada uno y qué hacer.',
  related: ['offline', 'cant-sign-in', 'feature-turned-off', 'contact-support'],
  sections: [
    {
      heading: 'Vuelve a intentarlo más tarde',
      paragraphs: [
        '«Algo salió mal en el servidor. Vuelve a intentarlo más tarde.», «Este servicio no está disponible en este momento. Vuelve a intentarlo más tarde.» y «Un servicio externo no respondió. Vuelve a intentarlo más tarde.» El problema está del lado del servidor o en un servicio que usa, como el correo, la IA o el almacenamiento en la nube. No lo causó nada de lo que hiciste: espera un momento y vuelve a intentarlo.',
        '«Demasiados intentos. Espera un momento y vuelve a intentarlo.» Thoughty limita la frecuencia de algunas acciones, como iniciar sesión o enviar correos. Espera unos minutos.',
      ],
    },
    {
      heading: 'Recarga y vuelve a intentarlo',
      paragraphs: [
        '«Esto choca con un cambio hecho en otro lugar. Recarga y vuelve a intentarlo.» Algo cambió en otra pestaña o en otro dispositivo: recarga la página para verlo.',
        '«Este borrador se cambió en otro dispositivo.» El editor pregunta si quieres **Usar esa versión** o **Conservar esta versión**.',
        '«Todavía no se pudieron leer tus ajustes, así que este cambio no se guardó. Recarga la página y vuelve a intentarlo.» La página se abrió antes de que se pudieran leer tus ajustes: recárgala antes de cambiarlos.',
      ],
    },
    {
      heading: 'Inicia sesión o desbloquea',
      paragraphs: [
        '«Vuelve a iniciar sesión.» Tu sesión terminó: vuelve a iniciar sesión. «Esto está bloqueado. Quita el desenfoque con tu PIN para verlo.» La entrada o su diario está bloqueado con tu PIN. «Primero establece un PIN en tu perfil.» Para bloquear hace falta un PIN.',
      ],
    },
    {
      heading: 'Revisa lo que enviaste',
      paragraphs: [
        '«Faltan algunos de los datos enviados o no son válidos.» Un campo está vacío o no tiene la forma esperada: revisa lo que escribiste. «Es demasiado grande para enviarlo.» y «Este archivo supera el límite de subida.» Un archivo puede ocupar hasta 5 MB, un video hasta 50 MB. «Este tipo de archivo no se puede adjuntar.» Se pueden adjuntar imágenes, PDF, texto, audio y video.',
        '«No se encontró.» Se eliminó, quizá en otro dispositivo, o el enlace es incorrecto. «No tienes permiso para hacer esto.» Pertenece a otra persona, o necesita permisos que no tienes.',
      ],
    },
  ],
  tips: [
    'Busca en el centro de ayuda las palabras de un mensaje: el artículo sobre esa función cita sus propios mensajes.',
  ],
  limits: [
    '¿Sigues sin salir de ahí? Escríbenos desde la página Contacto, con el mensaje y lo que estabas haciendo.',
  ],
};

export default article;
