import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Sigue los ámbitos de tu vida',
  summary: 'Sigue los ámbitos de tu vida, como Salud, Trabajo o Amigos, con tus propias puntuaciones y cifras cada mes o cada año.',
  route: '/life',
  related: ['life-eras', 'stats-overview', 'quiet-mode', 'download-your-data'],
  sections: [
    {
      heading: 'Actívalo',
      steps: [
        'Abre **Perfil** y ve a **Apariencia**.',
        'Activa **Seguimiento vital** y pulsa **Guardar los cambios**.',
        'Abre **Análisis** › **Seguimiento vital**.',
      ],
      paragraphs: [
        'Al desactivarlo se vuelve a ocultar y se conserva todo lo que registraste.',
      ],
    },
    {
      heading: 'Empieza desde una plantilla',
      steps: [
        'La primera vez que abras **Seguimiento vital**, elige una plantilla, como Vida: lo básico, Trabajo: lo básico o El ejemplo completo, o elige **Elegir los ámbitos yo** y marca los ámbitos que quieras.',
        'Pulsa **Siguiente: elegir los indicadores**.',
      ],
      screenshot: {
        id: 'life-tracking-start',
        alt: 'El primer paso de la configuración del seguimiento vital: siete plantillas, de Vida: lo básico a El ejemplo completo, cada una con su descripción, sus ámbitos y su número de indicadores, y después Elegir los ámbitos yo.',
        caption: 'Empieza desde una plantilla, o desde los ámbitos que elijas.',
      },
      paragraphs: [
        'El ejemplo completo es la configuración entera de una persona, con ocho ámbitos: Vida, Salud, Trabajo, Pasiones, Vida social, Entrenamiento, Finanzas y Patrimonio. Tómalo entero y recórtalo, o toma solo lo que encaje con tu vida.',
      ],
    },
    {
      heading: 'Elige los indicadores y empieza',
      steps: [
        'Desmarca los indicadores que no quieras. Cada uno dice qué es: una puntuación o un número, con qué frecuencia se sigue y en qué sentido es mejor.',
        'Para seguir algo tuyo, escribe su nombre en **Tu propio indicador**, elige una puntuación del 1 al 5 o un número, mensual o anual, y pulsa **Añadir**.',
        'Pulsa **Empezar el seguimiento**.',
      ],
      screenshot: {
        id: 'life-tracking-pick-metrics',
        alt: 'El ámbito Vida en la configuración: Felicidad y General marcados, las demás puntuaciones de Perspectivas sin marcar, y Gratitud, un indicador propio, marcado, con un campo para añadir otro.',
        caption: 'Los indicadores de una plantilla, con uno tuyo.',
      },
      paragraphs: [
        'Un mensaje dice qué se añadió. Pulsa **Deshacer** para quitarlo: se va todo lo que añadió la plantilla, salvo los indicadores en los que hayas registrado valores desde entonces.',
        'Más adelante, pulsa **Añadir desde una plantilla** arriba del seguimiento vital para añadir más. Una plantilla nunca cambia lo que tienes: un ámbito o indicador con el mismo nombre se queda como está, y solo se añade lo que falta.',
      ],
    },
    {
      heading: 'Añade tus ámbitos',
      steps: [
        'Pulsa **Añadir un ámbito**, escribe un **Nombre** y, si quieres, un **Emoji**, un **Color de acento** y una **Descripción**.',
        'Pulsa **Añadir ámbito**.',
        'Mueve un ámbito arrastrándolo, o con las flechas arriba y abajo sobre su asa.',
      ],
      screenshot: {
        id: 'life-tracking-areas',
        alt: 'La página Seguimiento vital con tres ámbitos, Salud, Trabajo y Amigos, cada uno con su emoji, su descripción, su número de indicadores y sus botones editar, archivar y eliminar.',
        caption: 'Tus ámbitos, en tu orden.',
      },
      paragraphs: [
        'Archiva un ámbito para guardarlo con sus indicadores y valores, o elimínalo para borrarlos para siempre. Los **Subámbitos** agrupan los indicadores de un ámbito, como Citas, Amigos y Familia.',
      ],
    },
    {
      heading: 'Elige qué seguir',
      steps: [
        'Abre un ámbito y pulsa **Añadir un indicador**.',
        'Elige una **Puntuación**, en una escala del 1 al 5 salvo que elijas otra, con una etiqueta por puntuación si quieres, o un **Número**, con una **Unidad** y valores mínimo y máximo opcionales.',
        'Elige si es **Mensual** o **Anual**, en qué sentido es mejor, y escribe una **Ayuda (opcional)** que diga qué significa cada puntuación.',
        'Pulsa **Añadir indicador**.',
      ],
      paragraphs: [
        'En cuanto un indicador tiene valores, su tipo y su frecuencia ya no cambian. Archiva un indicador que dejes de seguir: sus valores se conservan.',
      ],
    },
    {
      heading: 'Rellena la cuadrícula',
      paragraphs: [
        'Cada indicador mensual tiene una cuadrícula con una fila por año y una columna por mes; los indicadores anuales comparten una fila de años. Escribe un valor y pasa a otra celda para guardarlo.',
        'Deja una celda vacía cuando no haya datos: no es cero. Escribe `n/a` cuando el periodo no aplique, como un indicador de trabajo en un mes sin empleo.',
        'Muévete entre celdas con las flechas. Intro guarda y baja, y Escape vuelve a lo guardado. Un valor que no encaja se queda en su celda, marcado, con el motivo debajo de la cuadrícula.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'La cuadrícula del indicador Felicidad, con una fila por año de 2024 a 2026 y una columna por mes, algunas celdas con puntuaciones del 1 al 5, una con n/a, y las etiquetas de la escala debajo.',
        caption: 'Una puntuación mensual: las celdas vacías no tienen datos.',
      },
    },
  ],
  tips: [
    'Las plantillas se escriben en el idioma de la aplicación en el momento de añadirlas. Sus indicadores de dinero van en € en español y en francés, y en $ en inglés: cambia la unidad del indicador si usas otra moneda.',
    'Tus valores siguen el desenfoque de privacidad y forman parte de la descarga de tus datos.',
  ],
  limits: [
    'Puedes tener hasta 50 ámbitos, y 20 subámbitos y 100 indicadores en cada ámbito.',
    'Primero llegan las puntuaciones y los números, mensuales o anuales; otros tipos, revisiones y gráficos llegarán después.',
  ],
};

export default article;
