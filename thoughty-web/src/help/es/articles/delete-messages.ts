import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'delete-messages',
  category: 'messages',
  title: 'Eliminar mensajes para ti',
  summary: 'Quita un mensaje o una conversación entera de tus Mensajes. Los demás escritores conservan los suyos.',
  route: '/messages',
  related: ['messages', 'group-conversations', 'message-requests'],
  sections: [
    {
      heading: 'Eliminar un mensaje',
      steps: [
        'Pulsa el botón de la papelera junto a la hora del mensaje, **Eliminar este mensaje para ti**.',
        'Confírmalo. Solo sale de tu conversación.',
      ],
    },
    {
      heading: 'Eliminar una conversación',
      steps: [
        'Pulsa **Eliminar la conversación** arriba de la conversación.',
        'Confírmalo. Todos los mensajes que tenía hasta ahora salen de tus Mensajes.',
      ],
      paragraphs: [
        'Si el otro escritor vuelve a escribir, la conversación vuelve solo con los mensajes nuevos. En un grupo, deja el grupo para dejar de recibir sus mensajes.',
      ],
    },
  ],
  limits: [
    'Eliminar es solo para ti: los demás escritores conservan todos los mensajes, y nada les avisa.',
    'No hay forma de eliminar un mensaje para el otro escritor, y una eliminación no se puede deshacer.',
    'Lo que eliminas también sale de los recuentos de no leídos, de la campana y de la descarga de tus datos.',
  ],
};

export default article;
