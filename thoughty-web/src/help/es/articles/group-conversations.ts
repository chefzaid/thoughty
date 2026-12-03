import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'group-conversations',
  category: 'messages',
  title: 'Hablar en grupo',
  summary: 'Crea un grupo de hasta 20 escritores, ponle nombre, añade miembros o sal de él.',
  route: '/messages',
  related: ['messages', 'share-in-a-message', 'delete-messages', 'messages-notifications'],
  sections: [
    {
      heading: 'Crear un grupo',
      steps: [
        'En **Social** › **Mensajes**, pulsa **Nuevo grupo** debajo de **Escribir a**.',
        'Marca al menos 2 **Miembros** entre los escritores que sigues y que te siguen.',
        'Si quieres, ponle un **Nombre**, de hasta 80 caracteres. Sin nombre, el grupo muestra los nombres de sus miembros.',
        'Escribe el **Primer mensaje** y pulsa **Crear el grupo**.',
      ],
      paragraphs: [
        'No hace falta que los miembros se sigan entre sí, y todos pueden escribir.',
      ],
    },
    {
      heading: 'Dentro del grupo',
      paragraphs: [
        '**Miembros**, encima de los mensajes, te muestra a ti y a los demás, con quien lo creó marcado con «creó el grupo». Cada mensaje muestra el nombre de quien lo escribió.',
      ],
      screenshot: {
        id: 'messages-group',
        alt: 'El grupo Caminantes del domingo: Miembros con Tú (creó el grupo), maya y sam, los botones Cambiar el nombre y Dejar el grupo, y tres mensajes, uno tuyo y uno de sam y otro de maya.',
        caption: 'Quien creó el grupo puede cambiarle el nombre y añadir miembros.',
      },
    },
    {
      heading: 'Cambiar el nombre o añadir un miembro',
      paragraphs: [
        'Solo quien creó el grupo puede **Cambiar el nombre** (vacío, lo quita) y añadir a un escritor que lo sigue y al que sigue con **Persona que añadir** y **Añadir**. Un miembro nuevo recibe los mensajes enviados a partir de entonces.',
      ],
    },
    {
      heading: 'Dejar un grupo',
      paragraphs: [
        'Pulsa **Dejar el grupo** y confírmalo. El grupo sale de tus Mensajes, de la campana y del recuento de no leídos, y no recibes nada más de él. Los mensajes que escribiste se quedan con los demás, con tu nombre.',
        'Cuando quien lo creó lo ha dejado, el grupo sigue, pero ya nadie puede añadir miembros ni cambiarle el nombre.',
      ],
    },
  ],
  limits: [
    'Un grupo reúne como máximo 20 escritores, tú incluido, salvo que los administradores de tu servidor fijen otro número; un grupo para el que lo bajaron conserva sus miembros.',
    'No se puede añadir a un escritor bloqueado por quien creó el grupo, o que lo bloqueó. Dos miembros con un bloqueo en cualquier sentido siguen en el grupo, y ninguno ve allí los mensajes del otro.',
  ],
};

export default article;
