import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'comfort-reads',
  category: 'highlights-and-memories',
  title: 'Relecturas amables en los días difíciles',
  summary: 'Después de un estado de ánimo muy bajo, Thoughty puede ofrecerte releer algunas de tus páginas favoritas o de gratitud.',
  route: '/journal',
  related: ['moods', 'read-like-a-book', 'highlights'],
  sections: [
    {
      heading: 'Lo que ves',
      paragraphs: [
        'Cuando guardas una entrada desde el editor con el estado de ánimo **Muy bajo**, puede aparecer una tarjeta tranquila debajo del editor: **Algunas páginas que guardaste con cariño**. Ofrece hasta tres entradas marcadas como favoritas o con la etiqueta `gratitud`, elegidas al azar: las tuyas, y las de los diarios compartidos contigo, que muestran quién las escribió.',
      ],
      steps: [
        'Haz clic en una para leerla en el lector. **Siguiente** pasa a las otras que se ofrecen.',
        'O pulsa **Ahora no** para guardar la tarjeta.',
      ],
      screenshot: {
        id: 'comfort-reads-card',
        alt: 'La tarjeta Algunas páginas que guardaste con cariño, con tres entradas anteriores para releer, cada una con su fecha, su título y sus primeras palabras, y un botón Ahora no.',
        caption: 'Tres de tus propias páginas, ofrecidas después de un día difícil.',
      },
    },
    {
      heading: 'Desactivarlo',
      steps: [
        'Abre **Perfil** › **Apariencia**.',
        'Desactiva **Relecturas amables en los días difíciles**.',
        'Pulsa **Guardar los cambios**.',
      ],
    },
  ],
  tips: [
    'La tarjeta nunca ofrece la entrada que acabas de escribir, una cápsula del tiempo sellada ni una entrada de la papelera.',
  ],
  limits: [
    'Se ofrece como mucho una vez al día en cada navegador, y solo cuando tienes entradas favoritas o de gratitud.',
    'No da consejos.',
  ],
};

export default article;
