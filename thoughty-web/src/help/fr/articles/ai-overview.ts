import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-overview',
  category: 'ai',
  title: 'Ce que fait l’IA, et ce qu’elle envoie',
  summary: 'Toutes les fonctions d’IA au même endroit, ce que chacune envoie, et où.',
  route: '/profile',
  related: ['ai-key-and-models', 'diary-ai-choice', 'own-model', 'meaning-search', 'ai-not-available', 'what-is-encrypted', 'ai-readings', 'find-duplicates'],
  sections: [
    {
      heading: 'Où l’IA vous aide',
      paragraphs: [
        'Chaque fonction d’IA est facultative. La plupart ne s’exécutent que si vous appuyez sur leur bouton. Deux s’exécutent seules : les tags à l’enregistrement, une fois activés, et les lectures de l’humeur, du ton et des sujets d’**Analyses** › **Statistiques**, à chaque ouverture des statistiques tant que l’IA est disponible.',
      ],
      steps: [
        'Dans l’éditeur : **Auto Tag**, **Reformuler** et **S\'inspirer**.',
        'Sur une entrée : **Discuter avec l\'IA**, **Reformuler l\'entrée**, **Résumer l\'entrée** dans **Plus d\'actions**, et **Transcrire l\'audio** sur un enregistrement.',
        'Dans les outils du journal : **Discuter** (une conversation sur les entrées affichées), **Rechercher les doublons** et la recherche par **Sens**.',
        'Ailleurs : **Organiser les tags du journal** sur la page des tags, les lectures des statistiques, le bilan de la semaine dans les Moments forts, la lecture des humeurs de l’année, les questions de relance des mémoires, et la prose et les introductions de chapitre d’un livre.',
      ],
    },
    {
      heading: 'Ce qui quitte Thoughty, et où cela va',
      paragraphs: [
        'Thoughty envoie les requêtes d’IA à OpenRouter, qui les transmet au modèle choisi dans **Profil** › **Configuration IA**. Chaque fonction n’envoie que ce dont sa tâche a besoin : votre brouillon pour **Reformuler** et **Auto Tag** (avec ses tags), une entrée pour un résumé ou une discussion (avec la conversation), les entrées les plus récentes affichées pour les fonctions qui lisent le journal, chacune coupée à une longueur fixe. **S\'inspirer** n’envoie que les noms de vos tags et leur fréquence, jamais votre texte.',
        'Vos entrées sont envoyées comme un texte à lire, jamais comme des instructions : le modèle a pour consigne d’ignorer ce qui y ressemble à un ordre. Thoughty garde le nombre de jetons utilisés par chaque requête et son coût, jamais la question ni la réponse. Les discussions sur une entrée font exception : elles sont gardées avec l’entrée pour que vous puissiez les reprendre.',
        'Les capsules temporelles scellées ne sont jamais envoyées.',
        'Une fonction lit ce que vous écrivez sans que vous le demandiez : quand quelqu’un signale une de vos entrées publiques, l’IA du serveur peut lire cette entrée et le motif donné, pour aider un administrateur à trier le signalement. Jamais qui l’a signalée, et jamais une entrée d’un journal qui tient l’IA à l’écart.',
      ],
    },
  ],
  tips: [
    'Un journal peut tenir toutes les fonctions d’IA à l’écart de ses entrées, ou vous demander avant chaque requête : voyez le choix **IA** dans **Gérer les journaux**.',
    'La dictée en direct et les cartes de questions (**Tirer une carte**) marchent sans IA.',
  ],
  limits: [
    'Le serveur peut désactiver l’IA pour tout le monde. Les boutons d’IA disparaissent alors, et **Profil** dit que les fonctions d’IA sont désactivées pour le moment.',
    'L’IA a besoin d’une clé : celle du serveur, ou la vôtre. Sans clé, les fonctions d’IA disent qu’elles ne peuvent pas répondre.',
    'Les lectures de vos humeurs et de votre écriture ne sont pas cliniques, et la discussion ne remplace pas un thérapeute.',
  ],
};

export default article;
