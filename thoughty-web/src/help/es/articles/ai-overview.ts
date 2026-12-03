import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-overview',
  category: 'ai',
  title: 'Lo que puede hacer la IA, y lo que envía',
  summary: 'Todas las funciones de IA en un solo lugar, lo que envía cada una y adónde va.',
  route: '/profile',
  related: ['ai-key-and-models', 'diary-ai-choice', 'own-model', 'meaning-search', 'ai-not-available', 'what-is-encrypted', 'ai-readings', 'find-duplicates'],
  sections: [
    {
      heading: 'Dónde ayuda la IA',
      paragraphs: [
        'Todas las funciones de IA son opcionales. La mayoría solo se ejecuta cuando pulsas su botón. Dos funcionan solas: el etiquetado al guardar, una vez que lo activas, y las lecturas del estado de ánimo, el tono y los temas de **Análisis** › **Estadísticas**, cada vez que se abren las estadísticas mientras la IA está disponible.',
      ],
      steps: [
        'En el editor: **Etiquetar automáticamente**, **Reformular** e **Inspírate**.',
        'En una entrada: **Hablar con la IA**, **Reformular la entrada**, **Resumir la entrada** en **Más acciones**, y **Transcribir el audio** en una grabación.',
        'En las herramientas del diario: **Conversar** (una conversación sobre las entradas que se muestran), **Buscar duplicados** y la búsqueda por **Significado**.',
        'En otros lugares: **Organizar las etiquetas del diario** en la página de etiquetas, las lecturas de las estadísticas, la reflexión semanal de Momentos destacados, la lectura del estado de ánimo del año, las preguntas de seguimiento de las memorias, y la prosa y las introducciones de los capítulos de un libro.',
      ],
    },
    {
      heading: 'Lo que sale de Thoughty, y adónde va',
      paragraphs: [
        'Thoughty envía las peticiones de IA a OpenRouter, que las pasa al modelo elegido en **Perfil** › **Configuración de la IA**. Cada función envía solo lo que su tarea necesita: tu borrador para **Reformular** y **Etiquetar automáticamente** (con sus etiquetas), una entrada para un resumen o un chat (con la conversación), las entradas más recientes a la vista para las funciones que leen el diario, cada una recortada a una longitud fija. **Inspírate** solo envía los nombres de tus etiquetas y con qué frecuencia las usas, nunca tu texto.',
        'Tus entradas se envían como texto para leer, nunca como instrucciones: se le indica al modelo que ignore todo lo que en ellas parezca una orden. Thoughty guarda cuántos tokens usó cada petición y cuánto costó, nunca lo que se preguntó ni lo que se respondió. Los chats sobre una entrada son la excepción: se guardan con su entrada para que puedas volver a ellos.',
        'Las cápsulas del tiempo selladas nunca se envían.',
        'Una función lee lo que escribes sin que lo pidas: cuando un lector reporta una de tus entradas públicas, la IA propia del servidor puede leer esa entrada y el motivo indicado, para ayudar a un administrador a clasificar el reporte. Nunca quién la reportó, y nunca una entrada cuyo diario mantiene fuera la IA.',
      ],
    },
  ],
  tips: [
    'Un diario puede mantener todas las funciones de IA lejos de sus entradas, o preguntarte antes de cada petición: consulta **IA** en **Gestionar diarios**.',
    'El dictado en directo y las tarjetas de preguntas (**Sacar una tarjeta**) funcionan sin IA.',
  ],
  limits: [
    'El servidor puede desactivar la IA para todos. Los botones de IA desaparecen entonces, y **Perfil** dice que las funciones de IA están desactivadas por ahora.',
    'La IA necesita una clave: la del servidor o la tuya. Sin ninguna, las funciones de IA dicen que no pueden responder.',
    'Las lecturas de tus estados de ánimo y de tu escritura no son clínicas, y el chat no es un terapeuta.',
  ],
};

export default article;
